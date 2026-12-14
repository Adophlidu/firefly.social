import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { prepareRenaissWithdraw } from '#/providers/renaiss/renaissApi.js';
import {
    getRenaissWithdrawQuoteQueryOptions,
    resolveRenaissWithdrawPreview,
} from '#/queries/renaiss/getRenaissWithdrawQuoteQueryOptions.js';

vi.mock('#/providers/renaiss/renaissApi.js', () => ({ prepareRenaissWithdraw: vi.fn() }));

const SAFE = '0x00000000000000000000000000000000000000FF';
const ME = '0x00000000000000000000000000000000000000aa';
const ARB_USDC = { chainId: 42161, address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', decimals: 6, symbol: 'USDC' };
const RELAY_QUOTE = {
    toTokenAmount: '9900000',
    minReceiveAmount: '9850000',
    toToken: { tokenSymbol: 'USDC', decimal: 6 },
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe('getRenaissWithdrawQuoteQueryOptions', () => {
    it('is enabled only with a Safe, a recipient, a destination and a USD amount > 0', () => {
        const base = { safe: SAFE, toAddress: ME, destination: ARB_USDC, usd: '10' };
        expect(getRenaissWithdrawQuoteQueryOptions(base).enabled).toBe(true);
        expect(getRenaissWithdrawQuoteQueryOptions({ ...base, safe: null }).enabled).toBe(false);
        expect(getRenaissWithdrawQuoteQueryOptions({ ...base, toAddress: undefined }).enabled).toBe(false);
        expect(getRenaissWithdrawQuoteQueryOptions({ ...base, destination: undefined }).enabled).toBe(false);
        for (const usd of ['', '0', '1.234', 'abc', '-1']) {
            expect(getRenaissWithdrawQuoteQueryOptions({ ...base, usd }).enabled).toBe(false);
        }
    });

    it('keys by account, recipient, destination and USDT base units', () => {
        const { queryKey } = getRenaissWithdrawQuoteQueryOptions({
            safe: SAFE,
            toAddress: ME,
            destination: ARB_USDC,
            usd: '10',
        });
        expect(queryKey.slice(-5)).toEqual([
            SAFE.toLowerCase(),
            ME.toLowerCase(),
            42161,
            ARB_USDC.address.toLowerCase(),
            '10000000000000000000',
        ]);
    });

    it('asks withdraw/prepare (never withdraw) and previews the minimum and the fee', async () => {
        vi.mocked(prepareRenaissWithdraw).mockResolvedValue({ method: 'relay_safe_exec', quote: RELAY_QUOTE });
        const options = getRenaissWithdrawQuoteQueryOptions({
            safe: SAFE,
            toAddress: ME,
            destination: ARB_USDC,
            usd: '10',
        });
        const queryClient = new QueryClient();
        const response = await queryClient.fetchQuery(options);

        expect(prepareRenaissWithdraw).toHaveBeenCalledWith({
            amount: '10000000000000000000',
            toAddress: ME,
            tokenAddress: ARB_USDC.address,
            chainId: 42161,
        });
        const preview = options.select!(response);
        expect(preview?.receive).toEqual({ amount: '9.85', symbol: 'USDC' });
        expect(preview?.feeUsd).toBeCloseTo(0.1, 6);
    });
});

describe('resolveRenaissWithdrawPreview', () => {
    const args = { usd: '10', destination: ARB_USDC };

    it('has no preview without a quote (USDT on the Safe chain)', () => {
        expect(resolveRenaissWithdrawPreview({ method: 'erc20_transfer', quote: null }, args)).toBeNull();
        expect(resolveRenaissWithdrawPreview({ quote: {} }, args)).toBeNull();
    });

    it('falls back to the destination decimals and symbol, and never shows a negative fee', () => {
        expect(resolveRenaissWithdrawPreview({ quote: { minReceiveAmount: '10500000' } }, args)).toEqual({
            receive: { amount: '10.5', symbol: 'USDC' },
            feeUsd: 0,
        });
    });
});
