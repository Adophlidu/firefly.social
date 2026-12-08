import { describe, expect, it } from 'vitest';

import { resolveSignedOutPromo } from '#/helpers/resolveSignedOutPromo.js';

describe('resolveSignedOutPromo', () => {
    it.each([
        ['/posts', 'discover', true, true],
        ['/activities', 'discover', true, true],
        ['/trades', 'discover', true, true],
        ['/predictions', 'discover', true, true],
        ['/predictions/leaderboard', 'predictions', true, false],
        ['/explore/channels/farcaster', 'explore', true, true],
        ['/events', 'events', true, false],
        ['/search/posts', 'search', true, false],
        ['/search/prediction', 'search', false, false],
        ['/club/lens/abc', 'club', true, true],
        ['/article/abc', 'article', true, true],
        ['/polymarket/profile/0xabc', 'wallet-profile', true, false],
        ['/perps/profile/0xabc', 'wallet-profile', true, false],
        ['/opinion/event/1', 'prediction-event', false, false],
        ['/token/hyperliquid/BTC', 'token', false, false],
        ['/tx/1/0xabc', 'tx', false, false],
        ['/profile/farcaster/dwr', 'profile', false, true],
        ['/profile/farcaster/dwr/relation/followers', 'profile-relation', false, false],
        ['/post/farcaster/0x1', 'post', false, true],
        ['/post/farcaster/0x1/likes', 'post', false, false],
    ])('%s → %s', (pathname, page, loginCard, banner) => {
        expect(resolveSignedOutPromo(pathname)).toMatchObject({ page, loginCard, banner });
    });

    it.each([
        '/following/posts',
        '/notifications',
        '/bookmarks',
        '/messages',
        '/settings',
        '/chat',
        '/perpetuals/BTC',
        '/world-cup',
        '/firefly-hotpot',
        '/event/firefly-is-back',
        '/intent/compose',
        '/event/fifa',
        '/profile',
        '/post/farcaster',
    ])('%s gets nothing', (pathname) => {
        expect(resolveSignedOutPromo(pathname)).toBeNull();
    });

    it('keeps one key across the tabs of a page', () => {
        expect(resolveSignedOutPromo('/profile/farcaster/dwr/posts')?.key).toBe('/profile/farcaster/dwr');
        expect(resolveSignedOutPromo('/profile/farcaster/dwr')?.key).toBe('/profile/farcaster/dwr');
        expect(resolveSignedOutPromo('/posts')?.key).toBe(resolveSignedOutPromo('/predictions')?.key);
    });
});
