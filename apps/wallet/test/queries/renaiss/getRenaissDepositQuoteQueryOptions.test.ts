import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { prepareRenaissDeposit } from '#/providers/renaiss/renaissApi.js';
import {
    getRenaissDepositQuoteQueryOptions,
    resolveRenaissDepositFeeUsd,
    resolveRenaissDepositReceive,
} from '#/queries/renaiss/getRenaissDepositQuoteQueryOptions.js';

vi.mock('#/providers/renaiss/renaissApi.js', () => ({ prepareRenaissDeposit: vi.fn() }));

const SAFE = '0x00000000000000000000000000000000000000FF';
const ME = '0x00000000000000000000000000000000000000aa';
const POLYGON_USDC = {
    chainId: 137,
    address: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
    decimals: 6,
    symbol: 'USDC',
};
const TRANSACTION = { to: '0xrelay', data: '0x' };

beforeEach(() => {
    vi.clearAllMocks();
});

describe('getRenaissDepositQuoteQueryOptions', () => {
    it('is enabled only with a Safe, a sender, a token and an amount > 0', () => {
        const base = { safe: SAFE, fromAddress: ME, token: POLYGON_USDC, amount: '5' };
        expect(getRenaissDepositQuoteQueryOptions(base).enabled).toBe(true);
        expect(getRenaissDepositQuoteQueryOptions({ ...base, safe: null }).enabled).toBe(false);
        expect(getRenaissDepositQuoteQueryOptions({ ...base, fromAddress: undefined }).enabled).toBe(false);
        expect(getRenaissDepositQuoteQueryOptions({ ...base, token: null }).enabled).toBe(false);
        for (const amount of ['', '0', '0.0000001', 'abc', '-1']) {
            expect(getRenaissDepositQuoteQueryOptions({ ...base, amount }).enabled).toBe(false);
        }
    });

    it('keys by account, token and base units', () => {
        const { queryKey } = getRenaissDepositQuoteQueryOptions({
            safe: SAFE,
            fromAddress: ME,
            token: POLYGON_USDC,
            amount: '5',
        });
        expect(queryKey.slice(-5)).toEqual([
            SAFE.toLowerCase(),
            ME.toLowerCase(),
            137,
            POLYGON_USDC.address.toLowerCase(),
            '5000000',
        ]);
    });

    it('asks deposit/prepare for the source token in its base units and reads the quote', async () => {
        vi.mocked(prepareRenaissDeposit).mockResolvedValue({
            method: 'relay',
            quote: {
                toTokenAmount: '4990000000000000000',
                minReceiveAmount: '4950000000000000000',
                toToken: { tokenSymbol: 'USDT', decimal: 18 },
            },
            transaction: TRANSACTION,
        });
        const queryClient = new QueryClient();
        const options = getRenaissDepositQuoteQueryOptions({
            safe: SAFE,
            fromAddress: ME,
            token: { ...POLYGON_USDC, price: 1 },
            amount: '5',
        });

        const response = await queryClient.fetchQuery(options);

        expect(prepareRenaissDeposit).toHaveBeenCalledWith({
            amount: '5000000',
            fromAddress: ME,
            tokenAddress: POLYGON_USDC.address,
            chainId: 137,
        });
        expect(options.select?.(response)).toEqual({
            receive: { amount: '4.95', symbol: 'USDT' },
            feeUsd: expect.closeTo(0.01, 5),
        });
    });
});

describe('resolveRenaissDepositFeeUsd', () => {
    const relay = (toTokenAmount: string) => ({
        method: 'relay',
        quote: { toTokenAmount, toToken: { tokenSymbol: 'USDT', decimal: 18 } },
        transaction: TRANSACTION,
    });

    it('is the USD sent less the estimated delivery', () => {
        const fee = resolveRenaissDepositFeeUsd(relay('9900000000000000000'), { amount: '5', price: 2 });
        expect(fee).toBeCloseTo(0.1);
    });

    it('never goes negative', () => {
        expect(resolveRenaissDepositFeeUsd(relay('5100000000000000000'), { amount: '5', price: 1 })).toBe(0);
    });

    it('is null for a plain transfer, without a price or without an estimate', () => {
        const plain = { method: 'erc20_transfer', transaction: TRANSACTION };
        expect(resolveRenaissDepositFeeUsd(plain, { amount: '5', price: 1 })).toBeNull();
        expect(resolveRenaissDepositFeeUsd(relay('5'), { amount: '5', price: undefined })).toBeNull();
        expect(
            resolveRenaissDepositFeeUsd(
                { method: 'relay', quote: {}, transaction: TRANSACTION },
                { amount: '5', price: 1 },
            ),
        ).toBeNull();
    });
});

describe('resolveRenaissDepositReceive', () => {
    const typed = { amount: '5', token: { symbol: 'USDT' } };

    it('moves the Renaiss USDT 1:1', () => {
        expect(resolveRenaissDepositReceive({ method: 'erc20_transfer', transaction: TRANSACTION }, typed)).toEqual({
            amount: '5',
            symbol: 'USDT',
        });
    });

    it('shows the minimum receive of a Relay quote, else its estimate, in the quoted decimals', () => {
        expect(
            resolveRenaissDepositReceive(
                {
                    method: 'relay',
                    quote: { toTokenAmount: '4990000', toToken: { tokenSymbol: 'USDC', decimal: 6 } },
                    transaction: TRANSACTION,
                },
                typed,
            ),
        ).toEqual({ amount: '4.99', symbol: 'USDC' });
        // No decimals or symbol: the Safe's 18-decimal USDT.
        expect(
            resolveRenaissDepositReceive(
                { method: 'relay', quote: { minReceiveAmount: '1500000000000000000' }, transaction: TRANSACTION },
                typed,
            ),
        ).toEqual({ amount: '1.5', symbol: 'USDT' });
    });

    it('has no preview without a usable quote', () => {
        expect(
            resolveRenaissDepositReceive({ method: 'relay', quote: null, transaction: TRANSACTION }, typed),
        ).toBeNull();
        expect(
            resolveRenaissDepositReceive(
                { method: 'relay', quote: { toTokenAmount: '1.5' }, transaction: TRANSACTION },
                typed,
            ),
        ).toBeNull();
        expect(resolveRenaissDepositReceive({ method: 'relay_solana', transaction: TRANSACTION }, typed)).toBeNull();
    });
});
