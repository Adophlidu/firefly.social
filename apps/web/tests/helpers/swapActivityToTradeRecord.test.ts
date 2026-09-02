import { describe, expect, test } from 'vitest';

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
    return {
        owner: '0x1111111111111111111111111111111111111111',
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash: '0xhash',
        router_address: '',
        dex_name: 'Uniswap',
        dex_logo: '',
        timestamp: '1',
        block_number: '1',
        from_token: createToken('0xsame', 'FROM'),
        to_token: createToken('0xsame', 'TO'),
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: true,
        repost_count: 0,
        to_chain_id: 137,
        followingSources: [],
        ...overrides,
    };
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
