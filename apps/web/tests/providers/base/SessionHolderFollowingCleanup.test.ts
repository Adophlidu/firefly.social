import { SessionType } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { queryClient } from '#/configs/queryClient.js';
import { followingQueryKeys, resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { SessionHolder } from '#/providers/base/SessionHolder.js';
import type { Session } from '#/providers/types/Session.js';

function createSession(profileId: string): Session {
    return {
        createdAt: 0,
        destroy: vi.fn(),
        expiresAt: 0,
        profileId,
        refresh: vi.fn(),
        serialize: vi.fn(() => ''),
        token: 'secret',
        type: SessionType.Farcaster,
    };
}

describe('SessionHolder Following cleanup', () => {
    beforeEach(() => {
        queryClient.clear();
        vi.restoreAllMocks();
    });

    test('an account A to B switch cancels old private requests before removing their data', async () => {
        const holder = new SessionHolder<Session>();
        await holder.resumeSession(createSession('account-a'));
        const scope = resolveFollowingQueryScope('account-a');
        queryClient.setQueryData(followingQueryKeys.posts(scope, ['Farcaster']), { owner: 'account-a' });

        const order: string[] = [];
        const originalCancel = queryClient.cancelQueries.bind(queryClient);
        const originalRemove = queryClient.removeQueries.bind(queryClient);
        vi.spyOn(queryClient, 'cancelQueries').mockImplementation(async (filters) => {
            order.push('following-cancel');
            await originalCancel(filters);
        });
        vi.spyOn(queryClient, 'removeQueries').mockImplementation((filters) => {
            if (filters?.predicate) order.push('following-remove');
            originalRemove(filters);
        });

        await holder.resumeSession(createSession('account-b'));
        await vi.waitFor(() => expect(order).toContain('following-remove'));

        expect(order.at(-1)).toBe('following-remove');
        expect(order.slice(0, -1)).toEqual(Array.from({ length: 6 }, () => 'following-cancel'));
        expect(holder.session?.profileId).toBe('account-b');
        expect(queryClient.getQueryData(followingQueryKeys.posts(scope, ['Farcaster']))).toBeUndefined();
    });
});
