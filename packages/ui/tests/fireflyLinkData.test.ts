import { describe, expect, it } from 'vitest';

import {
    type FireflyLinkTarget,
    parseFireflyLinkUrl,
    resolveFireflyLinkHref,
    resolveFireflyLinkPath,
    resolveFireflyLinkPendingLabel,
} from '#/fireflyLinkData.js';

const EVM = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
const SOL = '7PUHeQgSK8jxrWbgFFh3tZgFdxhKnp9DeHqS6dVhrxKJ';

const SITE = 'https://firefly.social';

describe('parseFireflyLinkUrl', () => {
    it.each<[string, FireflyLinkTarget]>([
        [
            '/post/farcaster/0x7a95106ba6368c3359cf995a0d721d6e0ad7d063',
            { kind: 'post', source: 'farcaster', id: '0x7a95106ba6368c3359cf995a0d721d6e0ad7d063' },
        ],
        ['/post/twitter/1850000000000000000', { kind: 'post', source: 'x', id: '1850000000000000000' }],
        ['/profile/x/VitalikButerin', { kind: 'profile', source: 'x', handle: 'VitalikButerin' }],
        ['/profile/bsky/jay.bsky.team/replies', { kind: 'profile', source: 'bsky', handle: 'jay.bsky.team' }],
        [`/profile/wallet/${EVM}`, { kind: 'wallet', address: EVM, chain: 'evm' }],
        [`/profile/wallets/${SOL}/transactions`, { kind: 'wallet', address: SOL, chain: 'solana' }],
        ['/opinion/event/9931?type=multi', { kind: 'prediction', platform: 'opinion', id: '9931', multi: true }],
        [
            '/polymarket/event/presidential-election-winner-2028?sid=1',
            { kind: 'prediction', platform: 'polymarket', id: 'presidential-election-winner-2028', multi: false },
        ],
        [`/polymarket/profile/${EVM}`, { kind: 'predictionTrader', platform: 'polymarket', address: EVM }],
        ['/token/cex/ethereum', { kind: 'token', market: 'cex', coingeckoId: 'ethereum' }],
        [`/token/dex/8453/${EVM}?category=holders`, { kind: 'token', market: 'dex', chainId: 8453, address: EVM }],
        ['/perpetuals/xyz%3ATSLA', { kind: 'perps', coin: 'xyz:TSLA' }],
        ['/tx/1/0xabc?view=sender', { kind: 'tx', chainId: 1, hash: '0xabc' }],
        ['/club/farcaster/base/members', { kind: 'club', source: 'farcaster', id: 'base' }],
        ['/article/abc', { kind: 'article', id: 'abc' }],
        ['/search/users?q=vitalik', { kind: 'search', type: 'users', query: 'vitalik' }],
        ['/search/lens/posts?q=eth', { kind: 'search', type: 'posts', query: 'eth', source: 'lens' }],
        ['/search/clubs/farcaster-channel?q=base', { kind: 'search', type: 'clubs', query: 'base' }],
        ['/predictions/category/sports/nba', { kind: 'predictionCategory', slugs: ['sports', 'nba'] }],
        ['/zh-Hans/token/cex/bitcoin', { kind: 'token', market: 'cex', coingeckoId: 'bitcoin' }],
    ])('parses %s', (path, expected) => {
        expect(parseFireflyLinkUrl(`${SITE}${path}`)).toEqual(expected);
    });

    it('accepts deployment subdomains', () => {
        expect(parseFireflyLinkUrl('https://canary.firefly.social/article/a')).toEqual({ kind: 'article', id: 'a' });
    });

    it.each([
        'https://evil.firefly.social/article/a',
        'https://firefly.social.evil.com/article/a',
        'http://firefly.social/article/a',
        'https://firefly.social:8443/article/a',
        'https://example.com/post/lens/1',
        '/article/a',
        'not a url',
        `${SITE}/`,
        `${SITE}/settings/general`,
        `${SITE}/notifications`,
        `${SITE}/post/mastodon/1`,
        `${SITE}/post/lens`,
        `${SITE}/profile/lens`,
        `${SITE}/profile/wallet/vitalik.eth`,
        `${SITE}/polymarket/profile/${SOL}`,
        `${SITE}/polymarket/market/x`,
        `${SITE}/token/cex/ETH`,
        `${SITE}/token/dex/0/${EVM}`,
        `${SITE}/token/ETH`,
        `${SITE}/perpetuals/BTC-USDC`,
        `${SITE}/tx/abc/0x1`,
        `${SITE}/club/x/1`,
        `${SITE}/article/a/b`,
        `${SITE}/search/users`,
        `${SITE}/search/lens/users?q=x`,
        `${SITE}/predictions/category`,
        `${SITE}/predictions/category/Sports`,
        `${SITE}/post/lens/%E0%A4%A`,
    ])('rejects %s', (href) => {
        expect(parseFireflyLinkUrl(href)).toBeNull();
    });
});

describe('resolveFireflyLinkPath', () => {
    it.each<[FireflyLinkTarget, string]>([
        [{ kind: 'post', source: 'bsky', id: 'did_rkey' }, '/post/bsky/did_rkey'],
        [{ kind: 'profile', source: 'bsky', handle: 'jay.bsky.team' }, '/profile/bsky/jay.bsky.team'],
        [{ kind: 'wallet', address: EVM, chain: 'evm' }, `/profile/wallet/${EVM}`],
        [{ kind: 'prediction', platform: 'opinion', id: '9931', multi: true }, '/opinion/event/9931?type=multi'],
        [{ kind: 'prediction', platform: 'polymarket', id: 'slug-a', multi: false }, '/polymarket/event/slug-a'],
        [{ kind: 'predictionTrader', platform: 'polymarket', address: EVM }, `/polymarket/profile/${EVM}`],
        [{ kind: 'token', market: 'cex', coingeckoId: 'bitcoin' }, '/token/cex/bitcoin'],
        [{ kind: 'token', market: 'dex', chainId: 8453, address: EVM }, `/token/dex/8453/${EVM}`],
        [{ kind: 'perps', coin: 'xyz:TSLA' }, '/perpetuals/xyz%3ATSLA'],
        [{ kind: 'tx', chainId: 1, hash: '0xabc' }, '/tx/1/0xabc'],
        [{ kind: 'club', source: 'farcaster', id: 'base' }, '/club/farcaster/base'],
        [{ kind: 'article', id: 'a b' }, '/article/a%20b'],
        [{ kind: 'search', type: 'users', query: 'vitalik' }, '/search/users?q=vitalik'],
        [{ kind: 'search', type: 'posts', query: 'eth', source: 'lens' }, '/search/lens/posts?q=eth'],
        [{ kind: 'search', type: 'clubs', query: 'base' }, '/search/clubs/farcaster-channel?q=base'],
        [{ kind: 'predictionCategory', slugs: ['sports', 'nba'] }, '/predictions/category/sports/nba'],
    ])('%j → %s', (target, path) => {
        expect(resolveFireflyLinkPath(target)).toBe(path);
    });

    it('prefixes the site url', () => {
        expect(resolveFireflyLinkHref({ kind: 'article', id: 'a' }, 'https://firefly.social')).toBe(
            'https://firefly.social/article/a',
        );
    });
});

describe('resolveFireflyLinkPendingLabel', () => {
    it('derives a readable label from identity', () => {
        expect(resolveFireflyLinkPendingLabel({ kind: 'profile', source: 'lens', handle: 'stani' })).toEqual({
            primary: '@stani',
        });
        expect(resolveFireflyLinkPendingLabel({ kind: 'wallet', address: EVM, chain: 'evm' })).toEqual({
            primary: '0xd8dA…6045',
        });
        expect(resolveFireflyLinkPendingLabel({ kind: 'club', source: 'farcaster', id: 'base' })).toEqual({
            primary: '/base',
        });
        expect(resolveFireflyLinkPendingLabel({ kind: 'predictionCategory', slugs: ['sports', 'la-liga'] })).toEqual({
            primary: 'La Liga',
        });
    });

    it('leaves post and article to the translated generic', () => {
        expect(resolveFireflyLinkPendingLabel({ kind: 'post', source: 'x', id: '1' })).toBeNull();
        expect(resolveFireflyLinkPendingLabel({ kind: 'article', id: 'a' })).toBeNull();
    });
});
