// ECDH P-256 + HKDF-SHA256 + AES-256-GCM; runs on WebCrypto in both the browser and Node.

const ECDH_PARAMS = { name: 'ECDH', namedCurve: 'P-256' } as const;
const HKDF_INFO = new TextEncoder().encode('firefly-recovery-phrase-v1');

interface SealedRecoveryPhrase {
    /** ephemeral public key, raw uncompressed point */
    epk: string;
    iv: string;
    ciphertext: string;
}

function toBase64(bytes: ArrayBuffer | Uint8Array) {
    return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

function fromBase64(value: string) {
    return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

async function deriveAesKey(privateKey: CryptoKey, publicKey: CryptoKey, usage: 'encrypt' | 'decrypt') {
    const secret = await crypto.subtle.deriveBits({ name: 'ECDH', public: publicKey }, privateKey, 256);
    const hkdfKey = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
        { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: HKDF_INFO },
        hkdfKey,
        { name: 'AES-GCM', length: 256 },
        false,
        [usage],
    );
}

/**
 * Encrypt a recovery phrase for the server.
 *
 * @param phrase - The recovery phrase
 * @param publicKey - Base64 raw P-256 public key of the server
 */
export async function sealRecoveryPhrase(phrase: string, publicKey: string): Promise<SealedRecoveryPhrase> {
    const serverKey = await crypto.subtle.importKey('raw', fromBase64(publicKey), ECDH_PARAMS, false, []);
    const ephemeral = await crypto.subtle.generateKey(ECDH_PARAMS, true, ['deriveBits']);
    const aesKey = await deriveAesKey(ephemeral.privateKey, serverKey, 'encrypt');

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, new TextEncoder().encode(phrase));

    return {
        epk: toBase64(await crypto.subtle.exportKey('raw', ephemeral.publicKey)),
        iv: toBase64(iv),
        ciphertext: toBase64(ciphertext),
    };
}

/**
 * Decrypt a recovery phrase sealed by sealRecoveryPhrase. Throws when it was not sealed for this key.
 *
 * @param sealed - The sealed recovery phrase
 * @param privateKey - Base64 PKCS#8 P-256 private key of the server
 */
export async function openRecoveryPhrase(sealed: SealedRecoveryPhrase, privateKey: string): Promise<string> {
    const serverKey = await crypto.subtle.importKey('pkcs8', fromBase64(privateKey), ECDH_PARAMS, false, [
        'deriveBits',
    ]);
    const ephemeralKey = await crypto.subtle.importKey('raw', fromBase64(sealed.epk), ECDH_PARAMS, false, []);
    const aesKey = await deriveAesKey(serverKey, ephemeralKey, 'decrypt');

    const plaintext = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: fromBase64(sealed.iv) },
        aesKey,
        fromBase64(sealed.ciphertext),
    );
    return new TextDecoder().decode(plaintext);
}
