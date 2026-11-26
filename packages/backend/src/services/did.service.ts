import crypto from 'crypto';
import { ethers } from 'ethers';
import { CryptoService } from './crypto.service';

export interface DidDocument {
  '@context': string[];
  id: string; // e.g. did:creator:0x...
  controller: string;
  verificationMethod: Array<{
    id: string;
    type: string;
    controller: string;
    publicKeyMultibase?: string;
    blockchainAccountId?: string;
  }>;
  authentication: string[];
  assertionMethod: string[];
  capabilityDelegation: string[];
  service?: Array<{
    id: string;
    type: string;
    serviceEndpoint: string;
  }>;
  created: string;
  updated: string;
}

export class DidService {
  /**
   * Create a standardized W3C DID Document for a creator
   */
  public static createDidDocument(
    creatorId: string,
    walletAddress: string,
    publicKey?: string,
    serviceEndpoint?: string
  ): DidDocument {
    const did = `did:creator:${walletAddress.toLowerCase()}`;
    const keyId = `${did}#key-1`;
    const now = new Date().toISOString();

    return {
      '@context': [
        'https://www.w3.org/ns/did/v1',
        'https://w3id.org/security/suites/ed25519-2020/v1'
      ],
      id: did,
      controller: did,
      verificationMethod: [
        {
          id: keyId,
          type: 'EcdsaSecp256k1RecoveryMethod2020',
          controller: did,
          blockchainAccountId: `eip155:1:${walletAddress.toLowerCase()}`,
          ...(publicKey ? { publicKeyMultibase: publicKey } : {})
        }
      ],
      authentication: [keyId],
      assertionMethod: [keyId],
      capabilityDelegation: [keyId],
      service: serviceEndpoint ? [
        {
          id: `${did}#creatorvault-storage`,
          type: 'CreatorVaultDecentralizedStorage',
          serviceEndpoint
        }
      ] : [],
      created: now,
      updated: now
    };
  }

  /**
   * Generate an EIP-4361 compliant SIWE challenge message
   */
  public static generateSiweMessage(params: {
    domain: string;
    address: string;
    statement: string;
    uri: string;
    version?: string;
    chainId: number;
    nonce: string;
    issuedAt?: string;
    expirationTime?: string;
  }): string {
    const {
      domain,
      address,
      statement,
      uri,
      version = '1',
      chainId,
      nonce,
      issuedAt = new Date().toISOString(),
      expirationTime = new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 mins
    } = params;

    return `${domain} wants you to sign in with your Ethereum account:
${ethers.getAddress(address)}

${statement}

URI: ${uri}
Version: ${version}
Chain ID: ${chainId}
Nonce: ${nonce}
Issued At: ${issuedAt}
Expiration Time: ${expirationTime}`;
  }

  /**
   * Verify SIWE signature and extract claims
   */
  public static verifySiweSignature(
    message: string,
    signature: string,
    expectedNonce: string,
    expectedAddress: string
  ): { valid: boolean; reason?: string } {
    try {
      // Check nonce in message
      const nonceMatch = message.match(/Nonce: ([a-zA-Z0-9]+)/);
      if (!nonceMatch || nonceMatch[1] !== expectedNonce) {
        return { valid: false, reason: 'Nonce mismatch or missing in message' };
      }

      // Check expiration time
      const expMatch = message.match(/Expiration Time: (.+)/);
      if (expMatch) {
        const expDate = new Date(expMatch[1]);
        if (expDate.getTime() < Date.now()) {
          return { valid: false, reason: 'Challenge signature has expired' };
        }
      }

      // Verify cryptographic signature
      const validSig = CryptoService.verifyWalletSignature(expectedAddress, message, signature);
      if (!validSig) {
        return { valid: false, reason: 'Cryptographic signature mismatch' };
      }

      return { valid: true };
    } catch (err) {
      return { valid: false, reason: (err as Error).message };
    }
  }
}

