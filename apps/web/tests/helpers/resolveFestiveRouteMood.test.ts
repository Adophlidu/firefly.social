import { describe, expect, it } from 'vitest';

import { resolveFestiveRouteMood } from '#/helpers/resolveFestiveRouteMood.js';

describe('resolveFestiveRouteMood', () => {
    it.each([
        ['/', 'full'],
        ['/posts', 'full'],
        ['/following/posts', 'full'],
        ['/post/farcaster/0xabc', 'full'],
        ['/profile/farcaster/1', 'full'],
        ['/settings/general', 'full'],
        ['/messages', 'full'],
        ['/trades', 'full'],
        ['/tokenomics', 'full'],
        ['/events', 'full'],
    ] as const)('keeps %s fully festive', (pathname, mood) => {
        expect(resolveFestiveRouteMood(pathname)).toBe(mood);
    });

    it.each([
        '/perpetuals',
        '/perpetuals/BTC',
        '/perps/profile/0x123',
        '/token/binance/btc',
        '/polymarket/event/123',
        '/opinion/event/9',
        '/predictions',
        '/predictions/category/sports',
        '/predictions/leaderboard',
        '/signup',
        '/event/cs2',
        '/firefly-hotpot',
    ])('calms the trading route %s', (pathname) => {
        expect(resolveFestiveRouteMood(pathname)).toBe('calm');
    });

    it('treats every chat route as chat', () => {
        expect(resolveFestiveRouteMood('/chat')).toBe('chat');
        expect(resolveFestiveRouteMood('/chat/abc')).toBe('chat');
    });
});

describe('resolveFestiveRouteMood on price lists', () => {
    it.each(['/explore/prediction/trending', '/explore/tokens'])('keeps %s calm', (pathname) => {
        expect(resolveFestiveRouteMood(pathname)).toBe('calm');
    });

    it('keeps the rest of explore fully festive', () => {
        expect(resolveFestiveRouteMood('/explore/users')).toBe('full');
    });
});
