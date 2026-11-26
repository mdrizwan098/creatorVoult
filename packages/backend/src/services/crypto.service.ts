import crypto from 'crypto';
import { ethers } from 'ethers';
import { config } from '../config';

export class CryptoService {
  private static masterKey = Buffer.from(
    config.masterEncryptionKey.padEnd(64, '0').slice(0, 64),
    'hex'
  );

  /**
   * Encrypt arbitrary buffer or string using AES-256-GCM
   */
  public static encryptAesGcm(
    data: Buffer | string,
    customKey?: Buffer
  ): { encryptedData: Buffer; iv: string; authTag: string } {
    const key = customKey || this.masterKey;
    const iv = crypto.randomBytes(12); // 96-bit IV recommended for GCM
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

    const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      encryptedData: encrypted,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex')
    };
  }

  /**
   * Decrypt AES-256-GCM encrypted buffer
   */
  public static decryptAesGcm(
    encryptedBuffer: Buffer,
    ivHex: string,
    authTagHex: string,
    customKey?: Buffer
  ): Buffer {
    const key = customKey || this.masterKey;
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);

    return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
  }

  /**
   * Calculate SHA-256 checksum in hex
   */
  public static sha256(data: Buffer | string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Encrypt OAuth access/refresh token for storage
   */
  public static encryptToken(token: string): { encrypted: string; iv: string; authTag: string } {
    const res = this.encryptAesGcm(token);
    return {
      encrypted: res.encryptedData.toString('base64'),
      iv: res.iv,
      authTag: res.authTag
    };
  }

  /**
   * Decrypt OAuth access/refresh token
   */
  public static decryptToken(encryptedBase64: string, iv: string, authTag: string): string {
    const buf = Buffer.from(encryptedBase64, 'base64');
    const decrypted = this.decryptAesGcm(buf, iv, authTag);
    return decrypted.toString('utf8');
  }

  /**
   * Verify Ethereum wallet signature (SIWE / standard personal_sign)
   */
  public static verifyWalletSignature(address: string, message: string, signature: string): boolean {
    try {
      const recoveredAddress = ethers.verifyMessage(message, signature);
      return recoveredAddress.toLowerCase() === address.toLowerCase();
    } catch (err) {
      console.error('[CryptoService] Wallet signature verification failed:', err);
      return false;
    }
  }

  /**
   * Generate secure random nonce
   */
  public static generateNonce(): string {
    return crypto.randomBytes(16).toString('hex');
  }
}

