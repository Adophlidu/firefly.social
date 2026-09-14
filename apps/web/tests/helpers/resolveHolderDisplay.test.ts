import { Source, WatchType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { resolveFollowingBadge, resolveHolderDisplay } from '#/helpers/resolveHolderDisplay.js';
import type { TokenHolderItem } from '#/providers/types/TokenHolder.js';

const OWNER = '0xdAC17F958D2ee523a2206206994597C13D831ec7';
const FORMATTED_OWNER = '0xdAC1...1ec7';

function buildItem(overrides: Partial<TokenHolderItem> = {}): TokenHolderItem {
    return {
        rank: 1,
        owner: OWNER,
        address: OWNER,
        amount: '100',
        percentage: '1.5',
        value: '100',
        ...overrides,
    };
}

describe('resolveHolderDisplay', () => {
    test('falls back to a truncated address without display info', () => {
        expect(resolveHolderDisplay(buildItem())).toEqual({
            primaryName: FORMATTED_OWNER,
            hasName: false,
            avatar: undefined,
        });
    });

    test('prefers the profile name for firefly', () => {
        const item = buildItem({
            owerDisplayInfo: {
                handle: 'alice.ff',
                name: 'Alice',
                platformId: 'uuid',
                avatarUrl: 'https://example.com/a.png',
                platform: 'firefly',
            },
        });
        expect(resolveHolderDisplay(item)).toEqual({
            primaryName: 'Alice',
            hasName: true,
            avatar: 'https://example.com/a.png',
            source: Source.Firefly,
        });
    });

    test('firefly falls back to handle when name is missing', () => {
        const item = buildItem({
            owerDisplayInfo: { handle: 'alice.ff', name: '', platformId: 'uuid', avatarUrl: '', platform: 'firefly' },
        });
        expect(resolveHolderDisplay(item).primaryName).toBe('alice.ff');
    });

    test.each(['twitter', 'farcaster', 'lens'] as const)('prefers the handle for %s', (platform) => {
        const item = buildItem({
            owerDisplayInfo: { handle: `alice.${platform}`, name: 'Alice', platformId: '1', avatarUrl: '', platform },
        });
        expect(resolveHolderDisplay(item).primaryName).toBe(`alice.${platform}`);
    });

    test.each([
        ['twitter', Source.Twitter],
        ['farcaster', Source.Farcaster],
        ['lens', Source.Lens],
    ] as const)('resolves the name badge source for %s', (platform, source) => {
        const item = buildItem({
            owerDisplayInfo: { handle: `alice.${platform}`, name: 'Alice', platformId: '1', avatarUrl: '', platform },
        });
        expect(resolveHolderDisplay(item).source).toBe(source);
    });

    test('prefers the ENS name for evm wallets', () => {
        const item = buildItem({
            owerDisplayInfo: {
                handle: '',
                name: '',
                platformId: OWNER,
                avatarUrl: '',
                ensHandle: 'alice.eth',
                platform: 'evm',
            },
        });
        expect(resolveHolderDisplay(item).primaryName).toBe('alice.eth');
        // ENS/address names carry no platform badge
        expect(resolveHolderDisplay(item).source).toBeUndefined();
    });

    test('solana wallet without ENS falls back to the truncated address', () => {
        const item = buildItem({
            address: 'So11111111111111111111111111111111111111112',
            owner: 'So11111111111111111111111111111111111111112',
            owerDisplayInfo: { handle: '', name: '', platformId: 'x', avatarUrl: '', platform: 'solana' },
        });
        expect(resolveHolderDisplay(item).primaryName).toBe('So11...1112');
    });

    test('reports hasName=false when no display-info field resolves to a name', () => {
        const item = buildItem({
            owerDisplayInfo: { handle: '', name: '', platformId: OWNER, avatarUrl: '', platform: 'evm' },
        });
        expect(resolveHolderDisplay(item).hasName).toBe(false);
    });

    test('reports hasName=true when a handle resolves', () => {
        const item = buildItem({
            owerDisplayInfo: { handle: 'alice.lens', name: '', platformId: '1', avatarUrl: '', platform: 'lens' },
        });
        expect(resolveHolderDisplay(item).hasName).toBe(true);
    });
});

describe('resolveFollowingBadge', () => {
    test('returns null without a source', () => {
        expect(resolveFollowingBadge(undefined)).toBeNull();
    });

    test('maps WatchType to badge platform', () => {
        expect(resolveFollowingBadge({ type: WatchType.Twitter })).toBe('x');
        expect(resolveFollowingBadge({ type: WatchType.Farcaster })).toBe('farcaster');
        expect(resolveFollowingBadge({ type: WatchType.Lens })).toBe('lens');
    });

    test('returns null for non-social sources', () => {
        expect(resolveFollowingBadge({ type: WatchType.Wallet })).toBeNull();
        expect(resolveFollowingBadge({ type: WatchType.SolanaWallet })).toBeNull();
    });
});
