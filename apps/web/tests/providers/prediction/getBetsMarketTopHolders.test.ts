import { PredictionPlatform } from '@dimensiondev/enums';
import type { PolymarketHolder } from '@dimensiondev/polymarket/types';
import { afterEach, expect, it, vi } from 'vitest';

import { getPolymarketBetsTopHolders } from '#/providers/firefly/prediction/getBetsTopHolders.js';
import { getBetsMarketTopHolders } from '#/providers/prediction/getBetsMarketTopHolders.js';
import type { BetsMarketDataForUI } from '#/types/prediction.js';

vi.mock('#/providers/firefly/prediction/getBetsTopHolders.js', () => ({
    getPolymarketBetsTopHolders: vi.fn(),
    getOpinionBetsTopHolders: vi.fn(),
}));

const market: BetsMarketDataForUI = {
    id: 'market',
    questionId: 'market',
    conditionId: 'condition',
    title: 'market',
    volume: '0',
    isResolved: false,
    isClosed: false,
    createTime: 0,
    outcomes: [{ id: 'yes', label: 'Yes', price: '0.5' }],
};

function holder(proxyWallet: string, name: string, pseudonym: string): PolymarketHolder {
    return {
        proxyWallet,
        name,
        pseudonym,
        bio: '',
        asset: 'yes',
        amount: 1,
        displayUsernamePublic: true,
        outcomeIndex: 0,
        profileImage: '',
        profileImageOptimized: '',
        verified: false,
    };
}

afterEach(() => {
    vi.resetAllMocks();
});

it('names a Polymarket holder by username, then pseudonym, then leaves it to the address', async () => {
    const placeholderWallet = '0xabcdef2222222222222222222222222222222222';
    vi.mocked(getPolymarketBetsTopHolders).mockResolvedValue([
        {
            token: 'yes',
            holders: [
                holder('0x1111111111111111111111111111111111111111', 'alice', 'Quiet-Harbor'),
                holder(
                    placeholderWallet,
                    '0xABCDEF2222222222222222222222222222222222-1700000000000',
                    'Calm-Window-Garden',
                ),
                holder('0x3333333333333333333333333333333333333333', '', ''),
            ],
        },
    ]);

    const [result] = await getBetsMarketTopHolders(PredictionPlatform.Polymarket, { market });

    expect(result.holders.map((x) => x.name)).toEqual(['alice', 'Calm-Window-Garden', undefined]);
});
