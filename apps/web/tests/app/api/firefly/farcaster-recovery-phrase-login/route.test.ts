import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetchJson, flags } = vi.hoisted(() => ({
    fetchJson: vi.fn(),
    flags: { farcasterRecoveryPhrase: true },
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson }));
vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: flags }));
// the real cipher is covered by tests/helpers/recoveryPhraseCipher.test.ts
vi.mock('#/helpers/recoveryPhraseCipher.js', () => ({
    openRecoveryPhrase: async ({ ciphertext }: { ciphertext: string }) => {
        if (ciphertext === 'tampered') throw new Error('OperationError');
        return ciphertext;
    },
}));
vi.mock('#/services/crypto.js', () => ({
    encryptAes256: (plaintext: string) => `encrypted(${plaintext})`,
    decryptAes256: (cipherText: string) => cipherText,
}));

import { POST } from '#/app/api/firefly/farcaster-recovery-phrase-login/route.js';
import { SessionFactory } from '#/providers/base/SessionFactory.js';
import type { FireflySession } from '#/providers/firefly/Session.js';

const MNEMONIC = Array.from({ length: 24 }, (_, i) => `word${i}`).join(' ');

const LOGIN_DATA = {
    fid: '123',
    signerPublickey: '0xpub',
    signerPrivatekey: 'abcdef',
    accessToken: 'legacy-token',
    access_token_v3: 'v3-token',
    refresh_token_v3: 'refresh-token',
    session_id: 'session-id',
    accountId: 'account-uuid',
    uid: '42',
    isNew: false,
};

function createRequest(mnemonic: string, authorization?: string) {
    return new NextRequest('https://firefly.social/api/firefly/farcaster-recovery-phrase-login', {
        method: 'POST',
        body: JSON.stringify({ epk: 'epk', iv: 'iv', ciphertext: mnemonic }),
        headers: authorization ? { Authorization: authorization } : undefined,
    });
}

describe('farcaster-recovery-phrase-login route', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        flags.farcasterRecoveryPhrase = true;
        // the backend omits `code` on success
        fetchJson.mockResolvedValue({ data: JSON.stringify(LOGIN_DATA) });
    });

    test('returns 404 when the feature is disabled', async () => {
        flags.farcasterRecoveryPhrase = false;

        const response = await POST(createRequest(MNEMONIC));

        expect(response.status).toBe(404);
        expect(fetchJson).not.toHaveBeenCalled();
    });

    test('rejects a phrase that cannot be opened', async () => {
        const response = await POST(createRequest('tampered'));

        expect(response.status).toBe(400);
        expect(fetchJson).not.toHaveBeenCalled();
    });

    test('rejects a plaintext phrase', async () => {
        const response = await POST(
            new NextRequest('https://firefly.social/api/firefly/farcaster-recovery-phrase-login', {
                method: 'POST',
                body: JSON.stringify({ mnemonic: MNEMONIC }),
            }),
        );

        expect(response.ok).toBe(false);
        expect(fetchJson).not.toHaveBeenCalled();
    });

    test('rejects a phrase with an invalid word count', async () => {
        const response = await POST(createRequest('word0 word1 word2'));

        expect(response.ok).toBe(false);
        expect(fetchJson).not.toHaveBeenCalled();
    });

    test('signs in with a normalized, encrypted phrase and returns both sessions', async () => {
        const response = await POST(createRequest(`  ${MNEMONIC.toUpperCase().replaceAll(' ', '  \n')} `));
        const json = await response.json();

        const [url, init] = fetchJson.mock.calls[0]!;
        expect(url).toContain('/v1/farcaster_account/login/fid');
        expect(new Headers(init.headers).get('Authorization')).toBeNull();
        expect(JSON.parse(init.body)).toEqual({ mnemonicPhrase: `encrypted(${MNEMONIC})`, isForce: true });

        expect(json.success).toBe(true);
        const farcasterSession = SessionFactory.createSession(json.data.farcasterSession);
        expect(farcasterSession.profileId).toBe('123');
        expect(farcasterSession.token).toBe('0xabcdef');

        const fireflySession = SessionFactory.createSession<FireflySession>(json.data.fireflySession);
        expect(fireflySession.profileId).toBe('42');
        expect(fireflySession.jwtPayload).toEqual({
            accessToken: 'v3-token',
            refreshToken: 'refresh-token',
            sessionId: 'session-id',
        });
    });

    test('binds to the signed-in account without returning a new Firefly session', async () => {
        const response = await POST(createRequest(MNEMONIC, 'Bearer current-token'));
        const json = await response.json();

        const [, init] = fetchJson.mock.calls[0]!;
        expect(new Headers(init.headers).get('Authorization')).toBe('Bearer current-token');
        expect(json.data.farcasterSession).toEqual(expect.any(String));
        expect(json.data.fireflySession).toBeNull();
    });

    test('maps the already-bound codes to a 409', async () => {
        fetchJson.mockResolvedValue({ code: 231 });

        const response = await POST(createRequest(MNEMONIC, 'Bearer current-token'));
        const json = await response.json();

        expect(response.status).toBe(409);
        expect(json.error.message).toContain('already bound');
    });

    test('surfaces the backend error when there is no data', async () => {
        fetchJson.mockResolvedValue({ code: 107, error: ['wrong mnemonic'] });

        const response = await POST(createRequest(MNEMONIC));
        const json = await response.json();

        expect(response.status).toBe(400);
        expect(json.error.message).toBe('wrong mnemonic');
    });
});
