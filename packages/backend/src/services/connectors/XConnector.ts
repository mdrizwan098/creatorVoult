import axios from 'axios';
import { IUniversalConnector, ConnectorAuthResult, SocialMediaPost } from './UniversalConnector';

export class XConnector implements IUniversalConnector {
  public platformName = 'x';
  private clientId = process.env.X_CLIENT_ID || '';
  private clientSecret = process.env.X_CLIENT_SECRET || '';

  public isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }

  public getAuthorizationUrl(state: string, redirectUri: string): string {
    if (!this.isConfigured()) {
      return `https://creatorvault.app/auth/pending-config?platform=x`;
    }
    const scopes = encodeURIComponent('tweet.read users.read offline.access');
    return `https://twitter.com/i/oauth2/authorize?response_type=code&client_id=${this.clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&scope=${scopes}&state=${state}&code_challenge=challenge&code_challenge_method=plain`;
  }

  public async handleCallback(code: string, redirectUri: string): Promise<ConnectorAuthResult> {
    if (!this.isConfigured()) {
      throw new Error('X/Twitter credentials not configured');
    }
    const basicAuth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
    const form = new URLSearchParams();
    form.append('code', code);
    form.append('grant_type', 'authorization_code');
    form.append('client_id', this.clientId);
    form.append('redirect_uri', redirectUri);
    form.append('code_verifier', 'challenge');

    const res = await axios.post('https://api.twitter.com/2/oauth2/token', form, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${basicAuth}`
      }
    });

    const { access_token, refresh_token, expires_in } = res.data;
    const userRes = await axios.get('https://api.twitter.com/2/users/me', {
      headers: { Authorization: `Bearer ${access_token}` }
    });

    const userData = userRes.data.data;
    return {
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresInSeconds: expires_in,
      tokenType: 'Bearer',
      scopes: ['tweet.read', 'users.read', 'offline.access'],
      platformUserId: userData.id,
      username: userData.username,
      displayName: userData.name
    };
  }

  public async refreshCredentials(refreshToken: string): Promise<ConnectorAuthResult> {
    const basicAuth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
    const form = new URLSearchParams();
    form.append('refresh_token', refreshToken);
    form.append('grant_type', 'refresh_token');
    form.append('client_id', this.clientId);

    const res = await axios.post('https://api.twitter.com/2/oauth2/token', form, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${basicAuth}`
      }
    });

    return {
      accessToken: res.data.access_token,
      refreshToken: res.data.refresh_token,
      expiresInSeconds: res.data.expires_in,
      tokenType: 'Bearer',
      scopes: ['tweet.read', 'users.read', 'offline.access'],
      platformUserId: '',
      username: '',
      displayName: ''
    };
  }

  public async fetchUserPosts(accessToken: string, limit = 20): Promise<SocialMediaPost[]> {
    try {
      const userRes = await axios.get('https://api.twitter.com/2/users/me', {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      const userId = userRes.data.data.id;

      const tweetsRes = await axios.get(`https://api.twitter.com/2/users/${userId}/tweets?max_results=${limit}&tweet.fields=created_at`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      return (tweetsRes.data.data || []).map((t: any) => ({
        externalId: t.id,
        title: t.text.slice(0, 50),
        caption: t.text,
        mediaType: 'article',
        mediaUrl: `https://twitter.com/i/web/status/${t.id}`,
        publishedAt: t.created_at,
        permalink: `https://twitter.com/i/web/status/${t.id}`
      }));
    } catch {
      return [];
    }
  }

  public async revokeToken(accessToken: string): Promise<boolean> {
    try {
      const basicAuth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
      const form = new URLSearchParams();
      form.append('token', accessToken);
      form.append('token_type_hint', 'access_token');
      form.append('client_id', this.clientId);
      await axios.post('https://api.twitter.com/2/oauth2/revoke', form, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${basicAuth}`
        }
      });
      return true;
    } catch {
      return false;
    }
  }
}

