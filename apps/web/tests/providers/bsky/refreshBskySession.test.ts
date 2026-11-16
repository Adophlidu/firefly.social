import { describe, expect, it, vi } from 'vitest';

import { SessionExpiredError } from '#/constants/error.js';
import { refreshBskySession } from '#/providers/bsky/refreshBskySession.js';
import type { BskySession } from '#/providers/bsky/Session.js';

const mocks = vi.hoisted(() => ({ refreshSession: vi.fn() }));

vi.mock('#/providers/bsky/createBskyAgent.js', () => ({
    createBskyPublicAgent: () => ({
        com: { atproto: { server: { refreshSession: mocks.refreshSession } } },
    }),
}));

const session = {
    did: 'did:plc:viewer',
    serviceUrl: 'https://entry.example',
    sessionPayload: { accessJwt: 'access', refreshJwt: 'refresh' },
} as unknown as BskySession;

function xrpcError(error: string) {
    return Object.assign(new Error('Account has been taken down'), { error });
}

describe('refreshBskySession', () => {
    it.each(['AccountTakedown', 'AccountDeactivated', 'ExpiredToken', 'InvalidToken'] as const)(
        'maps %s to SessionExpiredError',
        async (code) => {
            mocks.refreshSession.mockRejectedValueOnce(xrpcError(code));
            await expect(refreshBskySession(session)).rejects.toBeInstanceOf(SessionExpiredError);
        },
    );

    it('maps a deleted account (InvalidRequest "Could not find user info") to SessionExpiredError', async () => {
        const error = Object.assign(new Error('Could not find user info for account: did:plc:viewer'), {
            status: 400,
            error: 'InvalidRequest',
        });
        mocks.refreshSession.mockRejectedValueOnce(error);
        await expect(refreshBskySession(session)).rejects.toBeInstanceOf(SessionExpiredError);
    });

    it('rethrows other InvalidRequest errors untouched', async () => {
        const error = Object.assign(new Error('Input/body must be an object'), {
            status: 400,
            error: 'InvalidRequest',
        });
        mocks.refreshSession.mockRejectedValueOnce(error);
        await expect(refreshBskySession(session)).rejects.toBe(error);
    });

    it('rethrows network failures untouched', async () => {
        const error = new TypeError('Failed to fetch');
        mocks.refreshSession.mockRejectedValueOnce(error);
        await expect(refreshBskySession(session)).rejects.toBe(error);
    });

    it('rethrows unknown errors untouched', async () => {
        const error = Object.assign(new Error('boom'), { error: 'InternalServerError' });
        mocks.refreshSession.mockRejectedValueOnce(error);
        await expect(refreshBskySession(session)).rejects.toThrow('boom');
    });
});
