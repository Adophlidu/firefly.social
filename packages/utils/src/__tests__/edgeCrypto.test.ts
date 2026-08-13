import { describe, expect, it } from 'vitest';

import { decryptAes256Edge } from '../edgeCrypto';

function toHex(bytes: ArrayBuffer | Uint8Array) {
    return Array.from(new Uint8Array(bytes as ArrayBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

async function encrypt(plainText: string, keyHex: string, ivHex: string) {
    const keyBytes = Uint8Array.from(Buffer.from(keyHex, 'hex'));
    const ivBytes = Uint8Array.from(Buffer.from(ivHex, 'hex'));
    const cryptoKey = await crypto.subtle.importKey('raw', keyBytes, { name: 'AES-CBC' }, false, ['encrypt']);
    const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-CBC', iv: ivBytes },
        cryptoKey,
        new TextEncoder().encode(plainText),
    );
    return toHex(encrypted);
}

describe('decryptAes256Edge', () => {
    const key = 'a'.repeat(64); // 32 bytes hex-encoded
    const iv = 'b'.repeat(32); // 16 bytes hex-encoded

    it('decrypts a AES-256-CBC ciphertext produced with the same key/iv', async () => {
        const cipherText = await encrypt('hello firefly', key, iv);
        const decrypted = await decryptAes256Edge(cipherText, key, iv);
        expect(decrypted).toBe('hello firefly');
    });

    it('accepts a 0x-prefixed ciphertext/key/iv', async () => {
        const cipherText = await encrypt('0x-prefixed', key, iv);
        const decrypted = await decryptAes256Edge(`0x${cipherText}`, `0x${key}`, `0x${iv}`);
        expect(decrypted).toBe('0x-prefixed');
    });
});
