import { describe, expect, test } from 'vitest';

import { createSwapActivity } from '@tests/fixtures/swapActivity.js';

import { swapActivityToTradeRecord } from '#/helpers/swapActivityToTradeRecord.js';
import type { SwapActivity, SwapToken } from '#/providers/types/Firefly.js';

function createToken(address: string, symbol: string): SwapToken {
    return {
        address,
        symbol,
        name: symbol,
        logo: '',
        amount_str: '1000000',
        amount_num: '1',
        amount_usd: '10',
        decimal: 6,
        price: '10',
    };
}

function createActivity(overrides: Partial<SwapActivity> = {}): SwapActivity {
    return createSwapActivity({
        dex_name: 'Uniswap',
        from_token: createToken('0xsame', 'FROM'),
        to_token: createToken('0xsame', 'TO'),
        is_cross_chain: true,
        to_chain_id: 137,
        ...overrides,
    });
}

describe('swapActivityToTradeRecord', () => {
    test('uses the source-chain token perspective for a cross-chain sell', () => {
        expect(swapActivityToTradeRecord(createActivity(), '0xSame', 1)).toMatchObject({
            chainId: 1,
            type: 'sell',
        });
    });

    test('uses the destination-chain token perspective for a cross-chain buy with the same address', () => {
        expect(swapActivityToTradeRecord(createActivity(), '0xSame', 137)).toMatchObject({
            chainId: 1,
            type: 'buy',
        });
    });

    test('returns null when neither token address and chain match the current page', () => {
        expect(swapActivityToTradeRecord(createActivity(), '0xother', 137)).toBeNull();
    });
});
