/**
 * Browser-side Web Crypto API implementation for genuine client-side AES-256-GCM encryption
 */

export class WebCryptoClient {
  /**
   * Calculate SHA-256 checksum of an ArrayBuffer or File
   */
  public static async calculateSha256(data: ArrayBuffer | Uint8Array): Promise<string> {
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data as ArrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Generate random AES-256-GCM symmetric key in browser
   */
  public static async generateAesKey(): Promise<CryptoKey> {
    return window.crypto.subtle.generateKey(
      {
        name: 'AES-GCM',
        length: 256,
      },
      true,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypt ArrayBuffer using AES-256-GCM
   */
  public static async encrypt(
    buffer: ArrayBuffer,
    key: CryptoKey
  ): Promise<{ ciphertext: ArrayBuffer; iv: Uint8Array; ivHex: string }> {
    const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV
    const ciphertext = await window.crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv as BufferSource,
      },
      key,
      buffer
    );

    const ivHex = Array.from(iv).map(b => b.toString(16).padStart(2, '0')).join('');
    return { ciphertext, iv, ivHex };
  }

  /**
   * Decrypt ArrayBuffer using AES-256-GCM
   */
  public static async decrypt(
    ciphertext: ArrayBuffer,
    key: CryptoKey,
    iv: Uint8Array
  ): Promise<ArrayBuffer> {
    return window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv as BufferSource,
      },
      key,
      ciphertext
    );
  }

  /**
   * Export CryptoKey as raw hex string for local envelope storage
   */
  public static async exportKeyToHex(key: CryptoKey): Promise<string> {
    const raw = await window.crypto.subtle.exportKey('raw', key);
    return Array.from(new Uint8Array(raw)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Import raw hex string as CryptoKey
   */
  public static async importKeyFromHex(hex: string): Promise<CryptoKey> {
    const bytes = new Uint8Array(hex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
    return window.crypto.subtle.importKey(
      'raw',
      bytes,
      'AES-GCM',
      true,
      ['encrypt', 'decrypt']
    );
  }
}

