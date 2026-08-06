import { Source, WatchType } from '@dimensiondev/enums';
import { formatAddress } from '@dimensiondev/web3/utils';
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
    it('prefers the Firefly display info when fireflyUid is present', () => {
        mocks.getStampAvatarByProfileId.mockReturnValue('stamp-url');
        const info = resolvePerpsActivityTraderInfo(
            makeActivity({
                displayInfo: {
                    ensHandle: null,
                    avatarUrl: null,
                    fireflyName: 'alice',
                    fireflyUid: 'uid-1',
                    fireflyAvatarUrl: 'https://img/alice.png',
                },
            }),
        );
        expect(info.source).toBe(Source.Firefly);
        expect(info.displayName).toBe('alice');
        expect(info.avatarUrl).toBe('https://img/alice.png');
    });

    it('falls back to the first following source when no fireflyUid', () => {
        mocks.getStampAvatarByProfileId.mockReturnValue('stamp-url');
        const info = resolvePerpsActivityTraderInfo(
            makeActivity({
                followingSources: [{ type: WatchType.Wallet, name: 'bob', id: 'id-bob' }],
            }),
        );
        expect(info.displayName).toBe('bob');
        expect(info.source).toBe(Source.Wallet);
        expect(info.avatarUrl).toBe('stamp-url');
    });

    it('falls back to the ENS handle when no fireflyUid and no following source', () => {
        mocks.getStampAvatarByProfileId.mockReturnValue('wallet-stamp');
        const info = resolvePerpsActivityTraderInfo(
            makeActivity({
                displayInfo: {
                    ensHandle: 'trader.eth',
                    avatarUrl: null,
                    fireflyName: null,
                    fireflyUid: null,
                    fireflyAvatarUrl: null,
                },
            }),
        );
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
