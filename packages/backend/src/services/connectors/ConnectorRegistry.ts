import { IUniversalConnector } from './UniversalConnector';
import { InstagramConnector } from './InstagramConnector';
import { YouTubeConnector } from './YouTubeConnector';
import { FacebookConnector } from './FacebookConnector';
import { XConnector } from './XConnector';

export class ConnectorRegistry {
  private static connectors: Map<string, IUniversalConnector> = new Map<string, IUniversalConnector>([
    ['instagram', new InstagramConnector() as IUniversalConnector],
    ['youtube', new YouTubeConnector() as IUniversalConnector],
    ['facebook', new FacebookConnector() as IUniversalConnector],
    ['x', new XConnector() as IUniversalConnector]
  ]);

  public static getConnector(platform: string): IUniversalConnector {
    const conn = this.connectors.get(platform.toLowerCase());
    if (!conn) {
      throw new Error(`Unsupported social platform: ${platform}`);
    }
    return conn;
  }

  public static getAllPlatforms() {
    return Array.from(this.connectors.entries()).map(([platform, conn]) => ({
      platform,
      configured: conn.isConfigured(),
      status: conn.isConfigured() ? 'ready' : 'pending_configuration'
    }));
  }
}
