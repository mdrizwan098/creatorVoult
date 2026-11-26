import axios from 'axios';
import { IUniversalConnector, ConnectorAuthResult, SocialMediaPost } from './UniversalConnector';

export class YouTubeConnector implements IUniversalConnector {
  public platformName = 'youtube';
  private clientId = process.env.GOOGLE_CLIENT_ID || '';
  private clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';

  public isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }

  public getAuthorizationUrl(state: string, redirectUri: string): string {
    if (!this.isConfigured()) {
      return `https://creatorvault.app/auth/pending-config?platform=youtube`;
    }
    const scopes = encodeURIComponent('https://www.googleapis.com/auth/youtube.readonly');
    return `https://accounts.google.com/o/oauth2/v2/auth?client_id=${this.clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=code&scope=${scopes}&access_type=offline&prompt=consent&state=${state}`;
  }

  public async handleCallback(code: string, redirectUri: string): Promise<ConnectorAuthResult> {
    if (!this.isConfigured()) {
      throw new Error('YouTube/Google OAuth credentials not configured. Integration remains in pending state.');
    }
    const res = await axios.post('https://oauth2.googleapis.com/token', {
      client_id: this.clientId,
      client_secret: this.clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri
    });

    const { access_token, refresh_token, expires_in } = res.data;

    // Fetch Channel info
    const channelRes = await axios.get(
      'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
      { headers: { Authorization: `Bearer ${access_token}` } }
    );
    const item = channelRes.data.items?.[0];

    return {
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresInSeconds: expires_in,
      tokenType: 'Bearer',
      scopes: ['https://www.googleapis.com/auth/youtube.readonly'],
      platformUserId: item?.id || 'unknown_channel',
      username: item?.snippet?.customUrl || item?.snippet?.title || 'YouTube Channel',
      displayName: item?.snippet?.title || 'YouTube Creator'
    };
  }

  public async refreshCredentials(refreshToken: string): Promise<ConnectorAuthResult> {
    const res = await axios.post('https://oauth2.googleapis.com/token', {
      client_id: this.clientId,
      client_secret: this.clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    });
    return {
      accessToken: res.data.access_token,
      expiresInSeconds: res.data.expires_in,
      tokenType: 'Bearer',
      scopes: ['https://www.googleapis.com/auth/youtube.readonly'],
      platformUserId: '',
      username: '',
      displayName: ''
    };
  }

  public async fetchUserPosts(accessToken: string, limit = 20): Promise<SocialMediaPost[]> {
    try {
      const channelRes = await axios.get(
        'https://www.googleapis.com/youtube/v3/channels?part=contentDetails&mine=true',
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const uploadsListId = channelRes.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
      if (!uploadsListId) return [];

      const playlistRes = await axios.get(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadsListId}&maxResults=${limit}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      return (playlistRes.data.items || []).map((item: any) => ({
        externalId: item.snippet.resourceId.videoId,
        title: item.snippet.title,
        caption: item.snippet.description,
        mediaType: 'video',
        mediaUrl: `https://www.youtube.com/watch?v=${item.snippet.resourceId.videoId}`,
        publishedAt: item.snippet.publishedAt,
        permalink: `https://www.youtube.com/watch?v=${item.snippet.resourceId.videoId}`
      }));
    } catch (err) {
      console.warn('[YouTubeConnector] Fetch videos failed:', (err as Error).message);
      return [];
    }
  }

  public async revokeToken(accessToken: string): Promise<boolean> {
    try {
      await axios.post(`https://oauth2.googleapis.com/revoke?token=${accessToken}`);
      return true;
    } catch {
      return false;
    }
  }
}

