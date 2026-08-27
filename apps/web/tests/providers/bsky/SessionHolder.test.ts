import { SessionType } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { BskySession } from '#/providers/bsky/Session.js';

const { cancelAndRemoveFollowingQueries, createBskySessionAgent, publicAgent, sessionAgents } = vi.hoisted(() => ({
    cancelAndRemoveFollowingQueries: vi.fn(),
    createBskySessionAgent: vi.fn(),
    publicAgent: { kind: 'public' },
    sessionAgents: [{ kind: 'session-a' }, { kind: 'session-b' }],
}));

vi.mock('#/helpers/followingQueryKeys.js', () => ({ cancelAndRemoveFollowingQueries }));
vi.mock('#/providers/bsky/createBskyAgent.js', () => ({
    createBskyPublicAgent: () => publicAgent,
    createBskySessionAgent,
}));

import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';

function createSession(profileId: string): BskySession {
    return {
        profileId,
        type: SessionType.Bsky,
    } as BskySession;
}

describe('BskySessionHolder', () => {
    beforeEach(() => {
        bskySessionHolder.removeSession();
        cancelAndRemoveFollowingQueries.mockReset();
        cancelAndRemoveFollowingQueries.mockResolvedValue(undefined);
        createBskySessionAgent.mockReset();
        createBskySessionAgent.mockReturnValueOnce(sessionAgents[0]).mockReturnValueOnce(sessionAgents[1]);
    });

    test('does not expose the new account agent before old Following queries are removed', async () => {
        await bskySessionHolder.resumeSession(createSession('account-a'));
        expect(bskySessionHolder.agent).toBe(sessionAgents[0]);

        let finishCleanup!: () => void;
        cancelAndRemoveFollowingQueries.mockReturnValueOnce(
            new Promise<void>((resolve) => {
                finishCleanup = resolve;
            }),
        );

        const switching = bskySessionHolder.resumeSession(createSession('account-b'));

        expect(bskySessionHolder.session).toBeNull();
        expect(bskySessionHolder.agent).toBe(sessionAgents[0]);
        expect(createBskySessionAgent).toHaveBeenCalledOnce();

        finishCleanup();
        await switching;

        expect(bskySessionHolder.session?.profileId).toBe('account-b');
        expect(bskySessionHolder.agent).toBe(sessionAgents[1]);
        expect(createBskySessionAgent).toHaveBeenCalledTimes(2);
    });
});
