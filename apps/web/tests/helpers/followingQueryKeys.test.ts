import { ActivitiesPlatform, Source } from '@dimensiondev/enums';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, test, vi } from 'vitest';

import {
    cancelAndRemoveFollowingQueries,
    followingQueryKeys,
    resolveFollowingQueryScope,
} from '#/helpers/followingQueryKeys.js';

describe('following query keys', () => {
    test('uses an opaque client scope instead of the account identity', () => {
        const identity = 'private-profile-id';
        const scope = resolveFollowingQueryScope(identity);
        const queryKey = followingQueryKeys.posts(scope, [Source.Farcaster]);

        expect(scope).not.toContain(identity);
        expect(JSON.stringify(queryKey)).not.toContain(identity);
        expect(resolveFollowingQueryScope(identity)).toBe(scope);
    });

    test('drops the followed Lens accounts behind the Following Takes on logout', async () => {
        const client = new QueryClient();
        const scope = resolveFollowingQueryScope('takes-viewer');
        client.setQueryData(followingQueryKeys.takesAuthors(scope), ['0xabc']);

        await cancelAndRemoveFollowingQueries(client);

        expect(client.getQueryData(followingQueryKeys.takesAuthors(scope))).toBeUndefined();
    });

    test('distinguishes unfiltered activities from an explicit full selection', () => {
        const active = [ActivitiesPlatform.Snapshot, ActivitiesPlatform.Paragraph];
        expect(followingQueryKeys.activities('scope', active, [])).not.toEqual(
            followingQueryKeys.activities('scope', active, active),
        );
    });

    test('waits for cancellation before removing captured private queries and rotates the scope', async () => {
        const client = new QueryClient();
        const oldScope = resolveFollowingQueryScope('account-to-switch');
        client.setQueryData(followingQueryKeys.posts(oldScope, [Source.Lens]), { private: true });
        await client.fetchQuery({
            queryKey: ['posts', Source.Posts, 'discover-viewer', 'scope'],
            queryFn: async () => ({ viewer: true }),
            meta: { viewerScoped: true },
        });
        client.setQueryData(['posts', Source.Posts, 'discover', 'anonymous'], { anonymous: true });
        client.setQueryData(['unrelated'], { public: true });

        const order: string[] = [];
        const originalCancel = client.cancelQueries.bind(client);
        const originalRemove = client.removeQueries.bind(client);
        vi.spyOn(client, 'cancelQueries').mockImplementation(async (filters) => {
            order.push('cancel');
            await originalCancel(filters);
        });
        vi.spyOn(client, 'removeQueries').mockImplementation((filters) => {
            order.push('remove');
            originalRemove(filters);
        });

        await cancelAndRemoveFollowingQueries(client);

        expect(order.at(-1)).toBe('remove');
        expect(order.slice(0, -1)).toEqual(Array.from({ length: 6 }, () => 'cancel'));
        expect(client.getQueryData(['unrelated'])).toEqual({ public: true });
        expect(client.getQueryData(['posts', Source.Posts, 'discover', 'anonymous'])).toEqual({ anonymous: true });
        expect(client.getQueryData(['posts', Source.Posts, 'discover-viewer', 'scope'])).toBeUndefined();
        expect(client.getQueryData(followingQueryKeys.posts(oldScope, [Source.Lens]))).toBeUndefined();
        expect(resolveFollowingQueryScope('account-to-switch')).not.toBe(oldScope);
    });
});
