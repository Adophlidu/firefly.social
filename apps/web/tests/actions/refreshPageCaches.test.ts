import { beforeEach, describe, expect, it, vi } from 'vitest';

import { refreshPagesCache } from '#/actions/refreshPageCaches.js';
import { ProfilePagePath } from '#/schemas/RefreshPagesCache.js';

const revalidatePath = vi.hoisted(() => vi.fn());

vi.mock('next/cache.js', () => ({ revalidatePath }));

describe('ProfilePagePath', () => {
    it.each([
        '/profile/123456',
        '/profile/farcaster/vitalik.eth',
        '/profile/lens/stani/feed',
        '/profile/bsky/did:plc:abc123/replies',
        '/profile/wallet/0x1234567890abcdef1234567890abcdef12345678/nfts',
        '/profile/twitter/some%20handle',
    ])('accepts the profile path %s', (path) => {
        expect(ProfilePagePath.safeParse(path).success).toBe(true);
    });

    it.each([
        '/',
        '/profile',
        '/profile/',
        '/settings',
        '/profile/../',
        '/profile/lens/./feed',
        '/profile/lens/a/b/c',
        'profile/lens/stani',
        'https://firefly.social/profile/lens/stani',
        '/profile/lens/stani?x=1',
        '/profile/lens/stani\n/',
        `/profile/${'a'.repeat(300)}`,
    ])('rejects %j', (path) => {
        expect(ProfilePagePath.safeParse(path).success).toBe(false);
    });
});

describe('refreshPagesCache', () => {
    beforeEach(() => {
        revalidatePath.mockClear();
    });

    it('revalidates every valid profile path as a layout', async () => {
        await refreshPagesCache(['/profile/lens/stani', '/profile/farcaster/dwr'], 'layout');

        expect(revalidatePath).toHaveBeenCalledTimes(2);
        expect(revalidatePath).toHaveBeenCalledWith('/profile/lens/stani', 'layout');
        expect(revalidatePath).toHaveBeenCalledWith('/profile/farcaster/dwr', 'layout');
    });

    it('drops the whole call when any path is outside the profile pages', async () => {
        await refreshPagesCache(['/profile/lens/stani', '/'], 'layout');

        expect(revalidatePath).not.toHaveBeenCalled();
    });

    it('drops the call when the list is empty or too long', async () => {
        await refreshPagesCache([], 'layout');
        await refreshPagesCache(
            Array.from({ length: 11 }, (_, i) => `/profile/lens/user${i}`),
            'layout',
        );

        expect(revalidatePath).not.toHaveBeenCalled();
    });

    it('drops the call when the type is not layout', async () => {
        // Callers only ever revalidate layouts; anything else is a forged request.
        await refreshPagesCache(['/profile/lens/stani'], 'page' as 'layout');

        expect(revalidatePath).not.toHaveBeenCalled();
    });
});
