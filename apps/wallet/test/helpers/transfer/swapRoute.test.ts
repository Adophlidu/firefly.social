import { describe, expect, it } from 'vitest';

import { P_USDC_POLYGON_ADDRESS } from '#/constants/ethereum.js';
import {
    ARBITRUM_CHAIN_ID,
    ARBITRUM_USDC_ADDRESS,
    HYPERLIQUID_CHAIN_ID,
    hyperliquidUsdcTokenFallback,
} from '#/constants/hyperliquid.js';
import { resolveTransferSwapRoute } from '#/helpers/transfer/swapRoute.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

const BASE_USDC = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
const POLY_USDCE = '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174';

describe('resolveTransferSwapRoute', () => {
    it('bridges a non-pUSD deposit into Predictions to pUSD on Polygon', () => {
        expect(resolveTransferSwapRoute('predictions', 8453, BASE_USDC)).toEqual({
            toTokenAddress: P_USDC_POLYGON_ADDRESS,
            toChainId: 137,
            toDecimals: 6,
            freeGasTxType: FreeGasTxType.PolymarketDeposit,
            recipient: 'polymarket-proxy',
        });
    });

    it('bridges a non-USDC deposit into Perps to USDC on Hyperliquid, the route useDepositToHyperliquid executes', () => {
        expect(resolveTransferSwapRoute('perps', ARBITRUM_CHAIN_ID, POLY_USDCE)).toEqual({
            toTokenAddress: hyperliquidUsdcTokenFallback.address,
            toChainId: HYPERLIQUID_CHAIN_ID,
            toDecimals: 6,
            freeGasTxType: FreeGasTxType.TokenTransfer,
            recipient: 'self',
        });
        expect(resolveTransferSwapRoute('perps', 8453, BASE_USDC)).toEqual({
            toTokenAddress: hyperliquidUsdcTokenFallback.address,
            toChainId: HYPERLIQUID_CHAIN_ID,
            toDecimals: 6,
            freeGasTxType: FreeGasTxType.TokenTransfer,
            recipient: 'self',
        });
    });

    it('treats any other Polygon token than pUSD as a swap', () => {
        expect(resolveTransferSwapRoute('predictions', 137, POLY_USDCE)).toEqual({
            toTokenAddress: P_USDC_POLYGON_ADDRESS,
            toChainId: 137,
            toDecimals: 6,
            freeGasTxType: FreeGasTxType.PolymarketDeposit,
            recipient: 'polymarket-proxy',
        });
    });

    it('returns null for the direct-deposit routes and native tokens swap', () => {
        expect(resolveTransferSwapRoute('predictions', 137, P_USDC_POLYGON_ADDRESS)).toBeNull();
        expect(resolveTransferSwapRoute('perps', ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS)).toBeNull();
        expect(resolveTransferSwapRoute('predictions', 1, '0x0000000000000000000000000000000000000000')).toEqual({
            toTokenAddress: P_USDC_POLYGON_ADDRESS,
            toChainId: 137,
            toDecimals: 6,
            freeGasTxType: FreeGasTxType.PolymarketDeposit,
            recipient: 'polymarket-proxy',
        });
    });

    it('returns null without a destination or a resolved token', () => {
        expect(resolveTransferSwapRoute(null, 137, P_USDC_POLYGON_ADDRESS)).toBeNull();
        expect(resolveTransferSwapRoute('predictions', undefined, BASE_USDC)).toBeNull();
        expect(resolveTransferSwapRoute('predictions', 8453, undefined)).toBeNull();
    });
});
