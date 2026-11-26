import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { RegisterSchema, LoginSchema, WalletChallengeSchema, WalletVerifySchema, CreateDidSchema } from '@creatorvault/shared';
import { User, Wallet, Identity, AuditLog } from '../models';
import { config } from '../config';
import { CryptoService } from '../services/crypto.service';
import { DidService } from '../services/did.service';
import { BlockchainService } from '../services/blockchain.service';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';
import { EventBus } from '../orchestrator/EventBus';
import { SystemEventType } from '@creatorvault/shared';

export const authRouter = Router();

// In-memory nonce store for active SIWE challenges
const activeSiweChallenges = new Map<string, { nonce: string; message: string; expiresAt: number }>();

/**
 * Traditional Registration
 */
authRouter.post('/register', async (req: Request, res: Response) => {
  try {
    const parsed = RegisterSchema.parse(req.body);
    const existing = await User.findOne({
      $or: [{ email: parsed.email }, { username: parsed.username }]
    });

    if (existing) {
      res.status(400).json({ error: 'Email or username already registered.' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(parsed.password, salt);
    const creatorId = `creator_${parsed.username.toLowerCase()}_${CryptoService.generateNonce().slice(0, 6)}`;

    const user = await User.create({
      email: parsed.email,
      username: parsed.username,
      passwordHash,
      displayName: parsed.displayName,
      creatorId,
      role: 'creator',
      isEmailVerified: true
    });

    const token = jwt.sign(
      { userId: user._id.toString(), creatorId: user.creatorId, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn as any }
    );

    await AuditLog.create({
      userId: user._id,
      action: 'USER_REGISTERED',
      status: 'success',
      details: { email: user.email, username: user.username }
    });

    EventBus.getInstance().publish({
      eventId: `reg_${user._id}`,
      type: SystemEventType.USER_REGISTERED,
      userId: user._id.toString(),
      creatorId: user.creatorId,
      timestamp: new Date().toISOString(),
      data: { username: user.username, email: user.email }
    });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        creatorId: user.creatorId,
        role: user.role
      }
    });
  } catch (err: any) {
    res.status(400).json({ error: err.errors || err.message });
  }
});

/**
 * Traditional Login
 */
authRouter.post('/login', async (req: Request, res: Response) => {
  try {
    const parsed = LoginSchema.parse(req.body);
    const user = await User.findOne({ email: parsed.email });

    if (!user || !(await user.comparePassword(parsed.password))) {
      await AuditLog.create({
        action: 'LOGIN_FAILED',
        status: 'failure',
        ipAddress: req.ip,
        details: { email: parsed.email }
      });
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = jwt.sign(
      { userId: user._id.toString(), creatorId: user.creatorId, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn as any }
    );

    await AuditLog.create({
      userId: user._id,
      action: 'LOGIN_SUCCESS',
      status: 'success',
      ipAddress: req.ip
    });

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        creatorId: user.creatorId,
        role: user.role,
        did: user.did
      }
    });
  } catch (err: any) {
    res.status(400).json({ error: err.errors || err.message });
  }
});

/**
 * Wallet Challenge (SIWE EIP-4361)
 */
authRouter.post('/wallet/challenge', (req: Request, res: Response) => {
  try {
    const { address, chainId } = WalletChallengeSchema.parse(req.body);
    const nonce = CryptoService.generateNonce();
    const domain = req.headers.host || 'creatorvault.io';

    const message = DidService.generateSiweMessage({
      domain,
      address,
      statement: 'Sign this cryptographic challenge to authenticate with CreatorVault 2.0 and verify identity ownership.',
      uri: `https://${domain}`,
      chainId,
      nonce
    });

    activeSiweChallenges.set(address.toLowerCase(), {
      nonce,
      message,
      expiresAt: Date.now() + 10 * 60 * 1000 // 10 minutes
    });

    res.json({ nonce, message });
  } catch (err: any) {
    res.status(400).json({ error: err.errors || err.message });
  }
});

/**
 * Wallet Signature Verification & Dual Auth Link
 */
authRouter.post('/wallet/verify', async (req: Request, res: Response) => {
  try {
    const { address, signature, message } = WalletVerifySchema.parse(req.body);
    const stored = activeSiweChallenges.get(address.toLowerCase());

    if (!stored) {
      res.status(400).json({ error: 'No active challenge found for this address. Request challenge first.' });
      return;
    }

    const verification = DidService.verifySiweSignature(message, signature, stored.nonce, address);
    if (!verification.valid) {
      res.status(401).json({ error: `Signature verification failed: ${verification.reason}` });
      return;
    }

    activeSiweChallenges.delete(address.toLowerCase());

    // Check if wallet exists in DB
    let wallet = await Wallet.findOne({ address: address.toLowerCase() });
    let user;

    if (wallet) {
      user = await User.findById(wallet.userId);
    }

    if (!user) {
      // Create new user for wallet
      const shortAddr = `${address.slice(0, 6)}...${address.slice(-4)}`;
      const creatorId = `creator_${address.slice(2, 8).toLowerCase()}`;
      user = await User.create({
        email: `${address.toLowerCase()}@vault.eth`,
        username: `eth_${address.slice(2, 8).toLowerCase()}`,
        passwordHash: await bcrypt.hash(CryptoService.generateNonce(), 10),
        displayName: shortAddr,
        creatorId,
        role: 'creator',
        did: `did:creator:${address.toLowerCase()}`
      });

      wallet = await Wallet.create({
        userId: user._id,
        address: address.toLowerCase(),
        chainId: 1,
        walletType: 'metamask',
        isPrimary: true,
        verifiedAt: new Date()
      });
    }

    const token = jwt.sign(
      { userId: user._id.toString(), creatorId: user.creatorId, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn as any }
    );

    EventBus.getInstance().publish({
      eventId: `wal_${address}_${Date.now()}`,
      type: SystemEventType.WALLET_CONNECTED,
      userId: user._id.toString(),
      creatorId: user.creatorId,
      timestamp: new Date().toISOString(),
      data: { address }
    });

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        creatorId: user.creatorId,
        role: user.role,
        did: user.did
      },
      wallet: wallet ? {
        address: wallet.address,
        chainId: wallet.chainId,
        verifiedAt: wallet.verifiedAt
      } : {
        address: address.toLowerCase(),
        chainId: 1,
        verifiedAt: new Date()
      }
    });
  } catch (err: any) {
    res.status(400).json({ error: err.errors || err.message });
  }
});

/**
 * Create Decentralized Identity (W3C DID Document & Blockchain Proof)
 */
authRouter.post('/did/create', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const wallet = await Wallet.findOne({ userId: user._id, isPrimary: true });
    const address = wallet ? wallet.address : `0x${CryptoService.generateNonce().padEnd(40, '0')}`;

    const did = `did:creator:${address.toLowerCase()}`;
    const didDoc = DidService.createDidDocument(user.creatorId, address, req.body.publicKey);

    // Save Identity Record
    let identity = await Identity.findOne({ userId: user._id });
    if (!identity) {
      identity = await Identity.create({
        userId: user._id,
        creatorId: user.creatorId,
        did,
        publicKey: req.body.publicKey || address,
        keyType: 'Secp256k1',
        verificationMethod: `${did}#key-1`,
        isVerified: true,
        verifiedAt: new Date()
      });
    }

    user.did = did;
    await user.save();

    // Register on-chain commitment via BlockchainService
    const onChainReceipt = await BlockchainService.registerIdentityProof(
      user.creatorId,
      did,
      identity.publicKey,
      `ipfs://${user.creatorId}-did-doc`
    );

    EventBus.getInstance().publish({
      eventId: `did_${user.creatorId}`,
      type: SystemEventType.IDENTITY_CREATED,
      userId: user._id.toString(),
      creatorId: user.creatorId,
      timestamp: new Date().toISOString(),
      data: { did, txHash: onChainReceipt.transactionHash }
    });

    res.json({
      identity,
      didDocument: didDoc,
      onChainProof: onChainReceipt
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Current Authenticated User Session
 */
authRouter.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const wallet = await Wallet.findOne({ userId: user._id });
    const identity = await Identity.findOne({ userId: user._id });

    res.json({
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        creatorId: user.creatorId,
        role: user.role,
        did: user.did,
        createdAt: user.createdAt
      },
      wallet: wallet ? {
        address: wallet.address,
        chainId: wallet.chainId,
        walletType: wallet.walletType
      } : null,
      identity: identity ? {
        did: identity.did,
        isVerified: identity.isVerified,
        verifiedAt: identity.verifiedAt,
        publicKey: identity.publicKey
      } : null
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
