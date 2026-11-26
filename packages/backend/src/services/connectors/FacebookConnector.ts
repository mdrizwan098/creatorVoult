import axios from 'axios';
import { IUniversalConnector, ConnectorAuthResult, SocialMediaPost } from './UniversalConnector';

export class FacebookConnector implements IUniversalConnector {
  public platformName = 'facebook';
  private appId = process.env.META_APP_ID || '';
  private appSecret = process.env.META_APP_SECRET || '';

  public isConfigured(): boolean {
    return Boolean(this.appId && this.appSecret);
  }

  public getAuthorizationUrl(state: string, redirectUri: string): string {
    if (!this.isConfigured()) {
      return `https://creatorvault.app/auth/pending-config?platform=facebook`;
    }
    const scopes = encodeURIComponent('pages_show_list,pages_read_engagement,pages_manage_posts');
    return `https://www.facebook.com/v19.0/dialog/oauth?client_id=${this.appId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&scope=${scopes}&state=${state}`;
  }

  public async handleCallback(code: string, redirectUri: string): Promise<ConnectorAuthResult> {
    if (!this.isConfigured()) {
      throw new Error('Meta/Facebook credentials not configured');
    }
    const res = await axios.get('https://graph.facebook.com/v19.0/oauth/access_token', {
      params: {
        client_id: this.appId,
        client_secret: this.appSecret,
        redirect_uri: redirectUri,
        code
      }
    });

    const accessToken = res.data.access_token;
    const userRes = await axios.get(`https://graph.facebook.com/me?access_token=${accessToken}`);

    return {
      accessToken,
      expiresInSeconds: res.data.expires_in || 3600 * 24 * 60,
      tokenType: 'Bearer',
      scopes: ['pages_show_list', 'pages_read_engagement'],
      platformUserId: userRes.data.id,
      username: userRes.data.name || `fb_${userRes.data.id}`,
      displayName: userRes.data.name || 'Facebook Creator'
    };
  }

  public async refreshCredentials(refreshToken: string): Promise<ConnectorAuthResult> {
    throw new Error('Facebook requires exchanging short-lived user tokens for long-lived tokens');
  }

  public async fetchUserPosts(accessToken: string, limit = 20): Promise<SocialMediaPost[]> {
    try {
      const res = await axios.get(
        `https://graph.facebook.com/v19.0/me/feed?fields=id,message,created_time,permalink_url&limit=${limit}&access_token=${accessToken}`
      );
      return (res.data.data || []).map((item: any) => ({
        externalId: item.id,
        title: item.message ? item.message.slice(0, 50) : `Facebook Post ${item.id}`,
        caption: item.message,
        mediaType: 'article',
        mediaUrl: item.permalink_url || '',
        publishedAt: item.created_time,
        permalink: item.permalink_url
      }));
    } catch {
      return [];
    }
  }

  public async revokeToken(accessToken: string): Promise<boolean> {
    return true;
  }
}

