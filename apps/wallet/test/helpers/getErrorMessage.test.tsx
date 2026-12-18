import { describe, expect, it } from 'vitest';
import { BaseError, InsufficientFundsError, UserRejectedRequestError } from 'viem';

import { BelowMinimumDepositError, FundsNotArrivedError, TransactionStatusUncertainError } from '#/constants/error.js';
import { RelayBridgeFailedError } from '#/helpers/swap/waitForRelayBridgeStatus.js';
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

describe('getUserFacingErrorMessage transfer errors', () => {
    it('maps the leg-B funds-not-arrived error', () => {
        expect(getUserFacingErrorMessage(new FundsNotArrivedError())).toMatchObject({ id: 'funds-not-arrived' });
    });

    it('maps a funds-not-arrived error nested as a cause', () => {
        const error = new Error('Deposit failed', { cause: new FundsNotArrivedError() });
        expect(getUserFacingErrorMessage(error).id).toBe('funds-not-arrived');
    });

    it('maps the below-minimum deposit error', () => {
        expect(getUserFacingErrorMessage(new BelowMinimumDepositError())).toMatchObject({
            id: 'below-minimum-deposit',
        });
    });

    it('maps a below-minimum deposit error nested as a cause', () => {
        const error = new Error('Deposit failed', { cause: new BelowMinimumDepositError() });
        expect(getUserFacingErrorMessage(error).id).toBe('below-minimum-deposit');
    });

    it('maps an uncertain submission error ahead of generic network timeout errors', () => {
        const error = new TransactionStatusUncertainError('operation was aborted due to timeout');
        expect(getUserFacingErrorMessage(error)).toMatchObject({
            id: 'transaction-status-uncertain',
            details: 'operation was aborted due to timeout',
        });
    });

    it('maps an uncertain submission error nested as a cause', () => {
        const error = new Error('Send failed', { cause: new TransactionStatusUncertainError('Failed to fetch') });
        expect(getUserFacingErrorMessage(error).id).toBe('transaction-status-uncertain');
    });

    it('maps a refunded Relay bridge error', () => {
        const error = new RelayBridgeFailedError({ status: 'refund' });
        expect(getUserFacingErrorMessage(error).id).toBe('relay-bridge-failed');
    });

    it('maps a slippage min-return error', () => {
        const error = new Error('execution reverted: Min return not reached');
        expect(getUserFacingErrorMessage(error).id).toBe('min-return-not-reached');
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
