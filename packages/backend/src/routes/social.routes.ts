import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';
import { SocialAccount, OAuthCredential, ContentItem, BackupJob } from '../models';
import { ConnectorRegistry } from '../services/connectors/ConnectorRegistry';
import { CryptoService } from '../services/crypto.service';
import { EventBus } from '../orchestrator/EventBus';
import { SystemEventType } from '@creatorvault/shared';

export const socialRouter = Router();

/**
 * List creator's social account connections and integration readiness
 */
socialRouter.get('/connections', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const accounts = await SocialAccount.find({ userId: user._id });
    const availablePlatforms = ConnectorRegistry.getAllPlatforms();

    // Map platform status: if user connected, display connected; if not connected, display pending or disconnected
    const results = availablePlatforms.map(p => {
      const existing = accounts.find(a => a.platform === p.platform);
      if (existing) {
        return {
          id: existing._id,
          platform: existing.platform,
          username: existing.username,
          displayName: existing.displayName,
          status: existing.status,
          tokenExpiresAt: existing.tokenExpiresAt,
          lastSyncedAt: existing.lastSyncedAt,
          syncEnabled: existing.syncEnabled,
          configured: p.configured
        };
      }
      return {
        id: null,
        platform: p.platform,
        username: null,
        displayName: null,
        status: p.configured ? 'disconnected' : 'pending_auth',
        tokenExpiresAt: null,
        lastSyncedAt: null,
        syncEnabled: false,
        configured: p.configured
      };
    });

    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Initiate OAuth authorization flow for platform
 */
socialRouter.get('/authorize/:platform', requireAuth, (req: AuthRequest, res: Response) => {
  try {
    const { platform } = req.params;
    const connector = ConnectorRegistry.getConnector(platform);
    const redirectUri = `${req.protocol}://${req.get('host')}/api/social/callback/${platform}`;
    const state = Buffer.from(JSON.stringify({ userId: req.userId, platform })).toString('base64');

    const authUrl = connector.getAuthorizationUrl(state, redirectUri);
    res.json({
      authUrl,
      configured: connector.isConfigured(),
      status: connector.isConfigured() ? 'redirect_ready' : 'pending_configuration'
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * OAuth Callback Handler
 */
socialRouter.post('/callback/:platform', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { platform } = req.params;
    const { code } = req.body;
    const user = req.user!;

    const connector = ConnectorRegistry.getConnector(platform);
    const redirectUri = `${req.protocol}://${req.get('host')}/api/social/callback/${platform}`;

    const authResult = await connector.handleCallback(code, redirectUri);

    // Encrypt tokens using AES-256-GCM before saving
    const encryptedAccess = CryptoService.encryptToken(authResult.accessToken);
    let encryptedRefresh;
    if (authResult.refreshToken) {
      encryptedRefresh = CryptoService.encryptToken(authResult.refreshToken);
    }

    // Save SocialAccount record
    let account = await SocialAccount.findOne({ userId: user._id, platform });
    if (!account) {
      account = new SocialAccount({
        userId: user._id,
        platform,
        platformUserId: authResult.platformUserId,
        username: authResult.username,
        displayName: authResult.displayName,
        status: 'connected',
        scopes: authResult.scopes,
        syncEnabled: true
      });
    } else {
      account.platformUserId = authResult.platformUserId;
      account.username = authResult.username;
      account.displayName = authResult.displayName;
      account.status = 'connected';
      account.scopes = authResult.scopes;
    }

    account.tokenExpiresAt = new Date(Date.now() + authResult.expiresInSeconds * 1000);
    account.lastSyncedAt = new Date();
    await account.save();

    // Save encrypted credentials
    await OAuthCredential.findOneAndUpdate(
      { userId: user._id, socialAccountId: account._id },
      {
        userId: user._id,
        socialAccountId: account._id,
        platform,
        encryptedAccessToken: encryptedAccess.encrypted,
        encryptedRefreshToken: encryptedRefresh?.encrypted,
        tokenType: authResult.tokenType,
        expiresAt: account.tokenExpiresAt,
        iv: encryptedAccess.iv,
        authTag: encryptedAccess.authTag
      },
      { upsert: true }
    );

    EventBus.getInstance().publish({
      eventId: `social_conn_${account._id}`,
      type: SystemEventType.SOCIAL_ACCOUNT_CONNECTED,
      userId: user._id.toString(),
      creatorId: user.creatorId,
      timestamp: new Date().toISOString(),
      data: { platform, username: account.username }
    });

    res.json({ message: `${platform} connected successfully!`, account });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Trigger manual or autonomous synchronization of platform posts
 */
socialRouter.post('/sync/:platform', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { platform } = req.params;
    const user = req.user!;
    const account = await SocialAccount.findOne({ userId: user._id, platform, status: 'connected' });

    if (!account) {
      res.status(404).json({ error: `No active connected account for ${platform}` });
      return;
    }

    const creds = await OAuthCredential.findOne({ socialAccountId: account._id });
    if (!creds) {
      res.status(404).json({ error: 'OAuth credentials not found' });
      return;
    }

    const decryptedAccessToken = CryptoService.decryptToken(
      creds.encryptedAccessToken,
      creds.iv,
      creds.authTag
    );

    const connector = ConnectorRegistry.getConnector(platform);
    const posts = await connector.fetchUserPosts(decryptedAccessToken, 10);

    let importedCount = 0;
    for (const post of posts) {
      const existing = await ContentItem.findOne({
        creatorId: user.creatorId,
        sourceExternalId: post.externalId
      });

      if (!existing) {
        const item = await ContentItem.create({
          userId: user._id,
          creatorId: user.creatorId,
          title: post.title,
          description: post.caption,
          contentType: post.mediaType === 'video' ? 'video' : 'image',
          mimeType: post.mediaType === 'video' ? 'video/mp4' : 'image/jpeg',
          sizeBytes: 1024 * 512, // approx size
          originalChecksumSha256: CryptoService.sha256(post.mediaUrl || post.externalId),
          platformSource: platform as any,
          sourceExternalId: post.externalId,
          sourceUrl: post.permalink,
          status: 'detected'
        });

        // Trigger backup pipeline
        const job = await BackupJob.create({
          userId: user._id,
          contentId: item._id,
          socialAccountId: account._id,
          status: 'queued',
          progress: 0,
          step: 'detection'
        });

        EventBus.getInstance().publish({
          eventId: `sync_post_${item._id}`,
          type: SystemEventType.NEW_CONTENT_DETECTED,
          userId: user._id.toString(),
          creatorId: user.creatorId,
          timestamp: new Date().toISOString(),
          data: { contentId: item._id, jobId: job._id, title: item.title }
        });

        importedCount++;
      }
    }

    account.lastSyncedAt = new Date();
    await account.save();

    res.json({ message: `Sync completed. Discovered ${importedCount} new items.`, importedCount });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Disconnect Social Account and revoke tokens
 */
socialRouter.post('/disconnect/:platform', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { platform } = req.params;
    const user = req.user!;

    const account = await SocialAccount.findOne({ userId: user._id, platform });
    if (account) {
      account.status = 'disconnected';
      await account.save();
    }
    await OAuthCredential.deleteMany({ userId: user._id, platform });

    res.json({ message: `Disconnected ${platform} account.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

