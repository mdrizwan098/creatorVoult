import { describe, it, expect } from 'vitest';
import { WebCryptoClient } from '../lib/crypto';

describe('WebCryptoClient Browser Cryptography', () => {
  it('Should generate AES-256-GCM key and export/import as hex', async () => {
    const key = await WebCryptoClient.generateAesKey();
    expect(key).toBeDefined();

    const hex = await WebCryptoClient.exportKeyToHex(key);
    expect(hex.length).toBe(64); // 32 bytes hex = 256 bits

    const imported = await WebCryptoClient.importKeyFromHex(hex);
    expect(imported).toBeDefined();
    expect(imported.algorithm.name).toBe('AES-GCM');
  });

  it('Should encrypt and decrypt buffer using AES-256-GCM', async () => {
    const key = await WebCryptoClient.generateAesKey();
    const message = 'Confidential Creator Master Artwork 2026';
    const buffer = new TextEncoder().encode(message).buffer;

    const { ciphertext, iv, ivHex } = await WebCryptoClient.encrypt(buffer, key);
    expect(ciphertext.byteLength).toBeGreaterThan(0);
    expect(ivHex.length).toBe(24); // 12 bytes hex

    const decryptedBuffer = await WebCryptoClient.decrypt(ciphertext, key, iv);
    const decryptedText = new TextDecoder().decode(decryptedBuffer);

    expect(decryptedText).toBe(message);
  });

  it('Should compute SHA-256 multihash checksum', async () => {
    const message = 'CreatorVault Sovereign Multihash';
    const buffer = new TextEncoder().encode(message).buffer;

    const hash = await WebCryptoClient.calculateSha256(buffer);
    expect(hash.length).toBe(64);
  });
});

