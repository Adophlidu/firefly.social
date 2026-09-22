import { Source, WatchType } from '@dimensiondev/enums';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { describe, expect, it, vi } from 'vitest';

import type { PerpsActivity } from '#/providers/types/Firefly.js';

const mocks = vi.hoisted(() => ({
    getStampAvatarByProfileId: vi.fn(),
}));

vi.mock('#/helpers/getStampAvatarByProfileId.js', () => ({
    getStampAvatarByProfileId: mocks.getStampAvatarByProfileId,
}));

const { resolvePerpsActivityTraderInfo } = await import('#/helpers/resolveTraderInfoForPerpsActivity.js');

const OWNER = '0xe1e2a52a21226ba37f28ba6cdf59f20156798f94';

function makeActivity(overrides: Partial<PerpsActivity> = {}): PerpsActivity {
    return {
        tx_key: '0xkey',
        hash: '0xhash',
        owner: OWNER,
        wallet: OWNER,
        coin: 'BTC',
        side: 'long',
        dir: 'Open Long',
        action: 'Open',
        pos_before: '0',
        net_sz: '0.5',
        crossed: 0,
        total_sz: '0.5',
        avg_px: '65000',
        notional: '32500',
        leverage_setting: '2.00',
        fee: '1',
        closed_pnl: '0',
        fill_count: 1,
        order_count: 1,
        event_at: 1783814401,
        timestamp: '1783814401',
        like_count: 0,
        is_like: false,
        ...overrides,
    };
}

describe('resolvePerpsActivityTraderInfo', () => {
    it('prefers the display info name and maps a social type to its source badge', () => {
        mocks.getStampAvatarByProfileId.mockReturnValue('stamp-url');
        const info = resolvePerpsActivityTraderInfo(
            makeActivity({
                displayInfo: {
                    id: 'twitter-1',
                    handle: 'alice',
                    name: 'alice',
                    avatar: 'https://img/alice.png',
                    type: WatchType.Twitter,
                    socialId: 'twitter-1',
                    walletAddress: null,
                },
            }),
        );
        expect(info.source).toBe(Source.Twitter);
        expect(info.displayName).toBe('alice');
        expect(info.avatarUrl).toBe('https://img/alice.png');
    });

    it('maps a bluesky display info type to its source badge', () => {
        mocks.getStampAvatarByProfileId.mockReturnValue('stamp-url');
        const info = resolvePerpsActivityTraderInfo(
            makeActivity({
                displayInfo: {
                    id: 'bluesky-1',
                    handle: 'alice.bsky.social',
                    name: 'alice',
                    avatar: 'https://img/alice.png',
                    type: WatchType.Bluesky,
                    socialId: 'bluesky-1',
                    walletAddress: null,
                },
            }),
        );
        expect(info.source).toBe(Source.Bsky);
    });

    it('falls back to the wallet handle when the display info type is a wallet', () => {
        mocks.getStampAvatarByProfileId.mockReturnValue('wallet-stamp');
        const info = resolvePerpsActivityTraderInfo(
            makeActivity({
                displayInfo: {
                    id: null,
                    handle: 'trader.eth',
                    name: null,
                    avatar: null,
                    type: WatchType.Wallet,
                    socialId: null,
                    walletAddress: OWNER,
                },
            }),
        );
        expect(info.source).toBeUndefined();
        expect(info.displayName).toBe('trader.eth');
        expect(info.avatarUrl).toBe('wallet-stamp');
    });

    it('formats the raw address when nothing else is available', () => {
        mocks.getStampAvatarByProfileId.mockReturnValue('wallet-stamp');
        const info = resolvePerpsActivityTraderInfo(makeActivity());
        expect(info.displayName).toBe(formatAddress(OWNER, 4));
        expect(info.avatarUrl).toBe('wallet-stamp');
    });

    it('uses wallet || owner as the profile address', () => {
        mocks.getStampAvatarByProfileId.mockReturnValue('wallet-stamp');
        const wallet = '0xaabbccdd00000000000000000000000000000000';
        resolvePerpsActivityTraderInfo(makeActivity({ wallet, owner: OWNER, leverage_setting: '' }));
        expect(mocks.getStampAvatarByProfileId).toHaveBeenCalledWith(Source.Wallet, wallet);
    });
});
