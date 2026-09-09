import { describe, expect, it } from 'vitest';
import { BaseError, InsufficientFundsError, UserRejectedRequestError } from 'viem';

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

describe('getUserFacingErrorMessage gas and rejection errors', () => {
    it.each([
        new InsufficientFundsError(),
        new Error('Transaction failed', { cause: new InsufficientFundsError() }),
        new Error('Transaction rejected\nDetails: insufficient funds for gas * price + value'),
        new BaseError('User rejected the request.', { cause: new InsufficientFundsError() }),
    ])('recognizes a gas shortfall in %s', (error) => {
        expect(getUserFacingErrorMessage(error).id).toBe('insufficient-gas');
    });

    it.each([
        new Error('User rejected request'),
        new Error('Cancelled'),
        new UserRejectedRequestError(new Error('Request dismissed')),
        { code: 4001, message: 'Request dismissed' },
        new Error('Transaction failed', { cause: { code: 4001, message: 'Request dismissed' } }),
    ])('preserves a real user rejection in %s', (error) => {
        expect(getUserFacingErrorMessage(error).id).toBe('user-rejected');
    });

    it('does not infer a gas error from transaction fee fields', () => {
        const error = new Error('Request failed\nTransaction: gas limit: 100000, maxPriorityFeePerGas: 100');
        expect(getUserFacingErrorMessage(error).id).toBe('unknown');
    });

    it('does not classify a generic relay rejection as user cancellation', () => {
        expect(getUserFacingErrorMessage(new Error('Transaction rejected by relay')).id).toBe('unknown');
    });

    it('handles circular provider causes', () => {
        const error = new Error('Request failed');
        error.cause = error;
        expect(getUserFacingErrorMessage(error).id).toBe('unknown');
    });
});
