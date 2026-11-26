export interface SocialMediaPost {
  externalId: string;
  title: string;
  caption?: string;
  mediaType: 'image' | 'video' | 'album' | 'article';
  mediaUrl: string;
  publishedAt: string;
  permalink?: string;
  metrics?: {
    likes?: number;
    views?: number;
    comments?: number;
    shares?: number;
  };
}

export interface ConnectorAuthResult {
  accessToken: string;
  refreshToken?: string;
  expiresInSeconds: number;
  tokenType: string;
  scopes: string[];
  platformUserId: string;
  username: string;
  displayName: string;
}

export interface IUniversalConnector {
  platformName: string;
  isConfigured(): boolean;
  getAuthorizationUrl(state: string, redirectUri: string): string;
  handleCallback(code: string, redirectUri: string): Promise<ConnectorAuthResult>;
  refreshCredentials(refreshToken: string): Promise<ConnectorAuthResult>;
  fetchUserPosts(accessToken: string, limit?: number): Promise<SocialMediaPost[]>;
  revokeToken(accessToken: string): Promise<boolean>;
}

