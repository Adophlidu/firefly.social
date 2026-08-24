import { describe, expect, it } from 'vitest';

import { getUserFacingErrorMessage } from '../../src/helpers/getErrorMessage.js';

describe('getUserFacingErrorMessage stock swap errors', () => {
    it.each([
        ['Not supported for Tokenized Stocks', 'stock-network-not-supported'],
        ['No liquidity route found', 'stock-no-liquidity'],
        ['Quote Expired', 'stock-quote-expired'],
        ['Market Closed', 'stock-market-closed'],
        ['Trading Suspended', 'stock-trading-suspended'],
        ['Enter at least $15 to swap tokenized stocks.', 'stock-minimum-amount'],
    ])('maps %s to %s', (message, id) => {
        expect(getUserFacingErrorMessage(new Error(message))).toMatchObject({ id, details: message });
    });
});
