import { privateKeyToAccount } from 'viem/accounts';
import { describe, expect, it, vi } from 'vitest';

import { verifyFrameAccountAssociation } from '#/helpers/verifyFrameAccountAssociation.js';

const custody = privateKeyToAccount('0x0000000000000000000000000000000000000000000000000000000000000001');
const stranger = privateKeyToAccount('0x0000000000000000000000000000000000000000000000000000000000000002');
const FID = 4242;
const DOMAIN = 'mini.example';

function encodeBase64Url(bytes: Uint8Array) {
    return btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

function encodeJson(value: unknown) {
    return encodeBase64Url(new TextEncoder().encode(JSON.stringify(value)));
}

async function createAssociation({
    signer = custody,
    header = { fid: FID, type: 'custody', key: custody.address },
    payload = { domain: DOMAIN },
}: {
    signer?: typeof custody;
    header?: Record<string, unknown>;
    payload?: Record<string, unknown>;
} = {}) {
    const encodedHeader = encodeJson(header);
    const encodedPayload = encodeJson(payload);
    const signature = await signer.signMessage({ message: `${encodedHeader}.${encodedPayload}` });
    const bytes = Uint8Array.from(
        signature
            .slice(2)
            .match(/../g)!
            .map((byte) => Number.parseInt(byte, 16)),
    );
    return { header: encodedHeader, payload: encodedPayload, signature: encodeBase64Url(bytes) };
}

const resolveCustody = vi.fn(async () => custody.address);

describe('verifyFrameAccountAssociation', () => {
    it('returns the fid when the signature recovers to the custody address for the domain', async () => {
        const association = await createAssociation();
        await expect(verifyFrameAccountAssociation(association, DOMAIN, resolveCustody)).resolves.toBe(FID);
        expect(resolveCustody).toHaveBeenCalledWith(`${FID}`);
    });

    it('compares the domain case-insensitively', async () => {
        const association = await createAssociation();
        await expect(verifyFrameAccountAssociation(association, 'Mini.Example', resolveCustody)).resolves.toBe(FID);
    });

    it('rejects a signature for another domain', async () => {
        const association = await createAssociation();
        await expect(verifyFrameAccountAssociation(association, 'other.example', resolveCustody)).resolves.toBeNull();
    });

    it('rejects a header signed by a key that is not the fid custody address', async () => {
        const association = await createAssociation({
            signer: stranger,
            header: { fid: FID, type: 'custody', key: stranger.address },
        });
        await expect(verifyFrameAccountAssociation(association, DOMAIN, resolveCustody)).resolves.toBeNull();
    });

    it('rejects a header whose claimed key differs from the signer', async () => {
        const association = await createAssociation({ header: { fid: FID, type: 'custody', key: stranger.address } });
        await expect(verifyFrameAccountAssociation(association, DOMAIN, resolveCustody)).resolves.toBeNull();
    });

    it('rejects a tampered header', async () => {
        const association = await createAssociation();
        const tampered = { ...association, header: encodeJson({ fid: 1, type: 'custody', key: custody.address }) };
        await expect(verifyFrameAccountAssociation(tampered, DOMAIN, resolveCustody)).resolves.toBeNull();
    });

    it('rejects non-custody types, bad fids and malformed encodings', async () => {
        await expect(
            verifyFrameAccountAssociation(
                await createAssociation({ header: { fid: FID, type: 'app_key', key: custody.address } }),
                DOMAIN,
                resolveCustody,
            ),
        ).resolves.toBeNull();
        await expect(
            verifyFrameAccountAssociation(
                await createAssociation({ header: { fid: -1, type: 'custody', key: custody.address } }),
                DOMAIN,
                resolveCustody,
            ),
        ).resolves.toBeNull();
        await expect(
            verifyFrameAccountAssociation({ header: '!!', payload: '!!', signature: '!!' }, DOMAIN, resolveCustody),
        ).resolves.toBeNull();
        await expect(
            verifyFrameAccountAssociation(
                { ...(await createAssociation()), signature: encodeBase64Url(new Uint8Array(10)) },
                DOMAIN,
                resolveCustody,
            ),
        ).resolves.toBeNull();
    });

    it('returns null when the custody lookup fails', async () => {
        const association = await createAssociation();
        const failing = vi.fn(async () => {
            throw new Error('rpc down');
        });
        await expect(verifyFrameAccountAssociation(association, DOMAIN, failing)).resolves.toBeNull();
    });
});
