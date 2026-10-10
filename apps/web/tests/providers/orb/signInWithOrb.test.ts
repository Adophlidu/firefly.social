import { InvalidResultError } from '@dimensiondev/utils/error';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchJson } from '#/helpers/fetchJson.js';
import { signInWithOrb } from '#/providers/orb/signInWithOrb.js';

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: vi.fn() }));
vi.mock('@dimensiondev/utils/delay', () => ({ delay: vi.fn(() => Promise.resolve()) }));

const mockedFetchJson = vi.mocked(fetchJson);

const READY = {
    phase: 'READY',
    session: 'session-capability',
    qrCode: 'data:image/png;base64,AAAA',
    deepLink: 'orbapp://orb/approve?secret=abc',
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
};

const CREDENTIALS = { processed: true, source: 'lens', user_id: '0x1', idToken: 'id', accessToken: 'access' };

function bodyOf(call: number) {
    return JSON.parse(mockedFetchJson.mock.calls[call]![1]!.body as string);
}

function toBase64Url(bytes: Uint8Array) {
    return Buffer.from(bytes).toString('base64url');
}

beforeEach(() => {
    mockedFetchJson.mockReset();
});

describe('signInWithOrb', () => {
    it('waits through provisioning, then polls with the PKCE verifier until approved', async () => {
        mockedFetchJson
            .mockResolvedValueOnce({ status: 'SUCCESS', data: { phase: 'PROVISIONING', retryAfterMs: 10 } })
            .mockResolvedValueOnce({ status: 'SUCCESS', data: READY })
            .mockResolvedValueOnce({ status: 'SUCCESS', data: { processed: false } })
            .mockResolvedValueOnce({ status: 'SUCCESS', data: CREDENTIALS });
        const onQr = vi.fn();

        await expect(signInWithOrb({ onQr })).resolves.toEqual(CREDENTIALS);

        expect(mockedFetchJson.mock.calls.map(([url]) => url)).toEqual([
            'https://orbapi.xyz/init-site-sign-in',
            'https://orbapi.xyz/init-site-sign-in',
            'https://orbapi.xyz/poll-site-sign-in',
            'https://orbapi.xyz/poll-site-sign-in',
        ]);
        expect(onQr).toHaveBeenCalledOnce();
        expect(onQr).toHaveBeenCalledWith(expect.objectContaining({ deepLink: READY.deepLink }));

        const init = bodyOf(0);
        const poll = bodyOf(2);
        expect(bodyOf(1)).toEqual(init);
        expect(init.state).toMatch(/^[\w-]{43}$/);
        expect(poll).toEqual({ session: READY.session, state: init.state, codeVerifier: expect.any(String) });
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(poll.codeVerifier));
        expect(init.codeChallenge).toBe(toBase64Url(new Uint8Array(digest)));
    });

    it('stops on a FAILED envelope', async () => {
        mockedFetchJson.mockResolvedValueOnce({ status: 'FAILED', msg: 'Site not opted in' });

        await expect(signInWithOrb({ onQr: vi.fn() })).rejects.toThrow('Site not opted in');
        expect(mockedFetchJson).toHaveBeenCalledOnce();
    });

    it('fails with InvalidResultError once the approval QR expires', async () => {
        mockedFetchJson.mockResolvedValueOnce({
            status: 'SUCCESS',
            data: { ...READY, expiresAt: new Date(Date.now() - 1000).toISOString() },
        });

        await expect(signInWithOrb({ onQr: vi.fn() })).rejects.toBeInstanceOf(InvalidResultError);
    });
});
