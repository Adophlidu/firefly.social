import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    createMemorySessionClient: vi.fn(),
    logout: vi.fn(),
    createBskyPublicAgent: vi.fn(),
    deleteSession: vi.fn(),
    warn: vi.fn(),
}));

vi.mock('#/providers/lens/createMemorySessionClient.js', () => ({
    createMemorySessionClient: mocks.createMemorySessionClient,
}));
vi.mock('#/providers/bsky/createBskyAgent.js', () => ({ createBskyPublicAgent: mocks.createBskyPublicAgent }));
vi.mock('#/libs/Logger.js', () => ({ logger: { warn: mocks.warn } }));

import { BskySession } from '#/providers/bsky/Session.js';
import { LensSession } from '#/providers/lens/Session.js';
import type { Account } from '#/providers/types/Account.js';
import { revokeRemoteSession } from '#/services/revokeRemoteSession.js';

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
        mocks.logout.mockResolvedValue({ isOk: () => true, value: undefined });
        mocks.createMemorySessionClient.mockResolvedValue({ logout: mocks.logout });
        mocks.deleteSession.mockResolvedValue({ success: true });
        mocks.createBskyPublicAgent.mockReturnValue({
            com: { atproto: { server: { deleteSession: mocks.deleteSession } } },
        });
    });

    it('returns before any revocation work starts', async () => {
        expect(revokeRemoteSession(createAccount(Source.Lens, lensSession))).toBeUndefined();
        expect(mocks.createMemorySessionClient).not.toHaveBeenCalled();

        await flush();
        expect(mocks.logout).toHaveBeenCalledTimes(1);
    });

    it('logs out the Lens authentication with a standalone client', async () => {
        revokeRemoteSession(createAccount(Source.Lens, lensSession));
        await flush();

        expect(mocks.createMemorySessionClient).toHaveBeenCalledWith(lensSession);
        expect(mocks.logout).toHaveBeenCalledTimes(1);
    });

    it('deletes the Bluesky session with its refresh JWT', async () => {
        revokeRemoteSession(createAccount(Source.Bsky, bskySession));
        await flush();

        expect(mocks.deleteSession).toHaveBeenCalledWith(undefined, {
            headers: { authorization: 'Bearer refresh-jwt' },
        });
    });

    it('swallows and logs a failed revocation', async () => {
        mocks.createMemorySessionClient.mockRejectedValue(new Error('network down'));

        expect(() => revokeRemoteSession(createAccount(Source.Lens, lensSession))).not.toThrow();
        await flush();

        expect(mocks.warn).toHaveBeenCalledTimes(1);
    });

    it('does nothing for other sessions', async () => {
        revokeRemoteSession(createAccount(Source.Farcaster, { type: 'Farcaster' }));
        await flush();

        expect(mocks.createMemorySessionClient).not.toHaveBeenCalled();
        expect(mocks.deleteSession).not.toHaveBeenCalled();
        expect(mocks.warn).not.toHaveBeenCalled();
    });
});
