import axios from 'axios';
import { IUniversalConnector, ConnectorAuthResult, SocialMediaPost } from './UniversalConnector';

export class InstagramConnector implements IUniversalConnector {
  public platformName = 'instagram';
  private clientId = process.env.INSTAGRAM_CLIENT_ID || '';
  private clientSecret = process.env.INSTAGRAM_CLIENT_SECRET || '';

  public isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }

  public getAuthorizationUrl(state: string, redirectUri: string): string {
    if (!this.isConfigured()) {
      return `https://creatorvault.app/auth/pending-config?platform=instagram`;
    }
    const scopes = encodeURIComponent('user_profile,user_media');
    return `https://api.instagram.com/oauth/authorize?client_id=${this.clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&scope=${scopes}&response_type=code&state=${state}`;
  }

  public async handleCallback(code: string, redirectUri: string): Promise<ConnectorAuthResult> {
    if (!this.isConfigured()) {
      throw new Error('Instagram API credentials not configured in environment. Integration remains pending authorization.');
    }
    const form = new URLSearchParams();
    form.append('client_id', this.clientId);
    form.append('client_secret', this.clientSecret);
    form.append('grant_type', 'authorization_code');
    form.append('redirect_uri', redirectUri);
    form.append('code', code);

    const tokenRes = await axios.post('https://api.instagram.com/oauth/access_token', form);
    const { access_token, user_id } = tokenRes.data;

    // Fetch user details
    const userRes = await axios.get(`https://graph.instagram.com/me?fields=id,username&access_token=${access_token}`);

    return {
      accessToken: access_token,
      expiresInSeconds: 3600 * 24 * 60, // 60 days for long-lived
      tokenType: 'Bearer',
      scopes: ['user_profile', 'user_media'],
      platformUserId: user_id || userRes.data.id,
      username: userRes.data.username || `ig_user_${user_id}`,
      displayName: userRes.data.username || 'Instagram Creator'
    };
  }

  public async refreshCredentials(refreshToken: string): Promise<ConnectorAuthResult> {
    throw new Error('Instagram Basic Display API does not support standard refresh tokens without client re-auth');
  }

  public async fetchUserPosts(accessToken: string, limit = 20): Promise<SocialMediaPost[]> {
    try {
      const res = await axios.get(
        `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,permalink,timestamp&limit=${limit}&access_token=${accessToken}`
      );
      return (res.data.data || []).map((item: any) => ({
        externalId: item.id,
        title: item.caption ? item.caption.slice(0, 50) : `Instagram Post ${item.id}`,
        caption: item.caption,
        mediaType: item.media_type === 'VIDEO' ? 'video' : 'image',
        mediaUrl: item.media_url,
        publishedAt: item.timestamp,
        permalink: item.permalink
      }));
    } catch (err) {
      console.warn('[InstagramConnector] Fetch posts failed:', (err as Error).message);
      return [];
    }
  }

  public async revokeToken(accessToken: string): Promise<boolean> {
    return true;
  }
}

