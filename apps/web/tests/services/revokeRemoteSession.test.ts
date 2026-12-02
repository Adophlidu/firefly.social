import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    revokeLensAuthentication: vi.fn(),
    createBskyPublicAgent: vi.fn(),
    deleteSession: vi.fn(),
    warn: vi.fn(),
}));

vi.mock('#/providers/lens/lensAuthenticationApi.js', () => ({
    revokeLensAuthentication: mocks.revokeLensAuthentication,
}));
vi.mock('#/providers/bsky/createBskyAgent.js', () => ({ createBskyPublicAgent: mocks.createBskyPublicAgent }));
vi.mock('#/libs/Logger.js', () => ({ logger: { warn: mocks.warn } }));

import { BskySession } from '#/providers/bsky/Session.js';
import { LensSession } from '#/providers/lens/Session.js';
import type { Account } from '#/providers/types/Account.js';
import type { FireflySession } from '#/providers/firefly/Session.js';
import { revokeFireflySession, revokeRemoteSession } from '#/services/revokeRemoteSession.js';

const lensSession = new LensSession('0xabc', 'access', 0, 0, 'refresh', '0xabc', 'id');
const bskySession = new BskySession('did:plc:abc', 0, 0, 'https://bsky.social', {
    did: 'did:plc:abc',
    handle: 'abc.bsky.social',
    accessJwt: 'access-jwt',
    refreshJwt: 'refresh-jwt',
    active: true,
});

function createAccount(source: Source, session: unknown) {
    return { profile: { source }, session } as Account;
}

function flush() {
    return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('revokeRemoteSession', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.revokeLensAuthentication.mockResolvedValue(undefined);
        mocks.deleteSession.mockResolvedValue({ success: true });
        mocks.createBskyPublicAgent.mockReturnValue({
            com: { atproto: { server: { deleteSession: mocks.deleteSession } } },
        });
    });

    it('returns before any revocation work starts', async () => {
        expect(revokeRemoteSession(createAccount(Source.Lens, lensSession))).toBeUndefined();
        expect(mocks.revokeLensAuthentication).not.toHaveBeenCalled();

        await flush();
        expect(mocks.revokeLensAuthentication).toHaveBeenCalledTimes(1);
    });

    it('revokes the Lens authentication directly with the removed session', async () => {
        revokeRemoteSession(createAccount(Source.Lens, lensSession));
        await flush();

        expect(mocks.revokeLensAuthentication).toHaveBeenCalledWith(lensSession);
    });

    it('deletes the Bluesky session with its refresh JWT', async () => {
        revokeRemoteSession(createAccount(Source.Bsky, bskySession));
        await flush();

        expect(mocks.deleteSession).toHaveBeenCalledWith(undefined, {
            headers: { authorization: 'Bearer refresh-jwt' },
        });
    });

    it('swallows and logs a failed revocation', async () => {
        mocks.revokeLensAuthentication.mockRejectedValue(new Error('network down'));

        expect(() => revokeRemoteSession(createAccount(Source.Lens, lensSession))).not.toThrow();
        await flush();

        expect(mocks.warn).toHaveBeenCalledTimes(1);
    });

    it('does nothing for other sessions', async () => {
        revokeRemoteSession(createAccount(Source.Farcaster, { type: 'Farcaster' }));
        await flush();

        expect(mocks.revokeLensAuthentication).not.toHaveBeenCalled();
        expect(mocks.deleteSession).not.toHaveBeenCalled();
        expect(mocks.warn).not.toHaveBeenCalled();
    });
});

describe('revokeFireflySession', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.unstubAllGlobals();
    });

    it('asks the backend to revoke the session of the access token, without waiting', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
        vi.stubGlobal('fetch', fetchMock);

        expect(
            revokeFireflySession({ jwtPayload: { accessToken: 'v3-access' } } as unknown as FireflySession),
        ).toBeUndefined();

        expect(fetchMock).toHaveBeenCalledOnce();
        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toMatch(/\/v3\/auth\/logout$/);
        expect(init).toMatchObject({
            method: 'POST',
            headers: { Authorization: 'Bearer v3-access' },
            keepalive: true,
        });
    });

    it('does nothing without a v3 access token', () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);

        revokeFireflySession(null);
        revokeFireflySession({ jwtPayload: null } as unknown as FireflySession);

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('swallows a failed request', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

        revokeFireflySession({ jwtPayload: { accessToken: 'v3-access' } } as unknown as FireflySession);
        await flush();

        expect(mocks.warn).toHaveBeenCalledOnce();
    });
});
