import { describe, expect, it } from 'vitest';

import { resolvePredictionsWithdrawToken } from '#/helpers/transfer/predictionsWithdrawToken.js';
import type { WithdrawSupportedToken } from '#/providers/types/Firefly.js';

function entry(chainId: number, address: string, symbol: string): WithdrawSupportedToken {
    return {
        chain_id: chainId,
        chain_name: `chain ${chainId}`,
        token_address: address,
        token_symbol: symbol,
        token_name: symbol,
        min_checkout_usd: 3,
        token_icon: '',
        token_decimals: 6,
    };
}

const ETH_DAI = entry(1, '0x6b175474e89094c44da98b954eedeac495271d0f', 'DAI');
const POLY_DAI = entry(137, '0x8f3cf7ad23cd3cadbd9735aff958023239c6a063', 'DAI');
const POLY_USDC = entry(137, '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359', 'USDC');
const POLY_USDCE = entry(137, '0x2791bca1f2de4661ed88a30c99a7a9449aa84174', 'USDC.e');
const BASE_USDC = entry(8453, '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', 'USDC');
// The backend sorts each chain by symbol, so DAI leads the Polygon rows.
const WHITELIST = [ETH_DAI, POLY_DAI, POLY_USDC, POLY_USDCE, BASE_USDC];

describe('resolvePredictionsWithdrawToken', () => {
    it('has nothing to offer without a whitelist', () => {
        expect(resolvePredictionsWithdrawToken(undefined, [])).toBeUndefined();
        expect(resolvePredictionsWithdrawToken([], [])).toBeUndefined();
    });

    it('defaults to Polygon USDC wherever it sits in the list', () => {
        expect(resolvePredictionsWithdrawToken(WHITELIST, [])).toBe(POLY_USDC);
    });

    it('takes the first whitelisted pick, matching addresses in any case', () => {
        const picks = [
            { address: '0x0000000000000000000000000000000000000001', chainId: 1 },
            { address: BASE_USDC.token_address.toUpperCase().replace('0X', '0x'), chainId: 8453 },
            { address: POLY_DAI.token_address, chainId: 137 },
        ];
        expect(resolvePredictionsWithdrawToken(WHITELIST, picks)).toBe(BASE_USDC);
    });

    it('does not match a pick on another chain', () => {
        expect(resolvePredictionsWithdrawToken(WHITELIST, [{ address: BASE_USDC.token_address, chainId: 1 }])).toBe(
            POLY_USDC,
        );
    });

    it('falls back to any Polygon entry, then to the first entry', () => {
        expect(resolvePredictionsWithdrawToken([ETH_DAI, POLY_DAI, POLY_USDCE], [])).toBe(POLY_DAI);
        expect(resolvePredictionsWithdrawToken([ETH_DAI, BASE_USDC], [])).toBe(ETH_DAI);
    });
});
