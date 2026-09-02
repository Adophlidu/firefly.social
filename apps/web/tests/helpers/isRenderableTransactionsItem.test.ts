import { Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { isRenderableTransactionsItem } from '#/helpers/isRenderableTransactionsItem.js';
import type { SwapActivity, SwapToken, TransactionsItem } from '#/providers/types/Firefly.js';

function createToken(overrides: Partial<SwapToken> = {}): SwapToken {
    return {
        address: '0xtoken',
        symbol: 'TOKEN',
        name: 'Token',
        logo: '',
        amount_str: '1',
        amount_num: '1',
        amount_usd: '1',
        decimal: 18,
        price: '1',
        ...overrides,
    };
}

function createSwapItem(overrides: Partial<SwapActivity> = {}): TransactionsItem {
    const activity: SwapActivity = {
        owner: '0x1111111111111111111111111111111111111111',
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash: '0xhash',
        router_address: '',
        dex_name: '',
        dex_logo: '',
        timestamp: '1',
        block_number: '1',
        from_token: createToken({ address: '0xfrom', symbol: 'FROM' }),
        to_token: createToken({ address: '0xto', symbol: 'TO' }),
        type: 'swap',
        target_token: createToken(),
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: false,
        repost_count: 0,
        followingSources: [],
        ...overrides,
    };

    return {
        source: Source.Swap,
        data: activity,
        timestamp: Number(activity.timestamp) * 1000,
        id: activity.hash,
    };
}

describe('isRenderableTransactionsItem', () => {
    test('filters a swap when neither token card has a usable identity', () => {
        const invalidToken = createToken({ address: '', symbol: '', name: '' });

        expect(
            isRenderableTransactionsItem(
                createSwapItem({
                    from_token: invalidToken,
                    to_token: invalidToken,
                }),
            ),
        ).toBe(false);
    });

    test('keeps a swap when one token card has a usable identity', () => {
        expect(
            isRenderableTransactionsItem(
                createSwapItem({
                    from_token: createToken({ address: '', symbol: '', name: '' }),
                }),
            ),
        ).toBe(true);
    });
});
