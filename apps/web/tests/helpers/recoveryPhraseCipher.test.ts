import { beforeAll, describe, expect, test } from 'vitest';

import { openRecoveryPhrase, sealRecoveryPhrase } from '#/helpers/recoveryPhraseCipher.js';

const PHRASE = 'abandon ability able about above absent absorb abstract absurd abuse access accident';

async function createKeyPair() {
    const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    return {
        publicKey: Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64'),
        privateKey: Buffer.from(await crypto.subtle.exportKey('pkcs8', pair.privateKey)).toString('base64'),
    };
}

describe('recoveryPhraseCipher', () => {
    let keys: Awaited<ReturnType<typeof createKeyPair>>;

    beforeAll(async () => {
        keys = await createKeyPair();
    });

    test('opens what it seals', async () => {
        const sealed = await sealRecoveryPhrase(PHRASE, keys.publicKey);

        expect(JSON.stringify(sealed)).not.toContain('abandon');
        await expect(openRecoveryPhrase(sealed, keys.privateKey)).resolves.toBe(PHRASE);
    });

    test('uses a fresh ephemeral key and iv for every seal', async () => {
        const first = await sealRecoveryPhrase(PHRASE, keys.publicKey);
        const second = await sealRecoveryPhrase(PHRASE, keys.publicKey);

        expect(first.epk).not.toBe(second.epk);
        expect(first.iv).not.toBe(second.iv);
        expect(first.ciphertext).not.toBe(second.ciphertext);
    });

    test('fails with a different private key', async () => {
        const other = await createKeyPair();
        const sealed = await sealRecoveryPhrase(PHRASE, keys.publicKey);

        await expect(openRecoveryPhrase(sealed, other.privateKey)).rejects.toThrow();
    });

    test('fails when the ciphertext is tampered with', async () => {
        const sealed = await sealRecoveryPhrase(PHRASE, keys.publicKey);
        const bytes = Buffer.from(sealed.ciphertext, 'base64');
        bytes[0] = bytes[0]! ^ 1;

        await expect(
            openRecoveryPhrase({ ...sealed, ciphertext: bytes.toString('base64') }, keys.privateKey),
        ).rejects.toThrow();
    });
});
