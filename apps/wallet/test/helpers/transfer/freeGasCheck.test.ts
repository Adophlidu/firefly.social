import { describe, expect, it } from 'vitest';

import { P_USDC_POLYGON_ADDRESS } from '#/constants/ethereum.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import { resolveTransferFreeGasCheck } from '#/helpers/transfer/freeGasCheck.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

const BASE_USDC = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';

describe('resolveTransferFreeGasCheck', () => {
    it('checks a polymarket_deposit for the direct pUSD deposit into Predictions', () => {
        expect(resolveTransferFreeGasCheck('predictions', 137, P_USDC_POLYGON_ADDRESS)).toEqual({
            chainId: 137,
            txType: FreeGasTxType.PolymarketDeposit,
            to: P_USDC_POLYGON_ADDRESS,
        });
    });

    it('checks a token_transfer for the direct Arbitrum USDC deposit into Perps', () => {
        expect(resolveTransferFreeGasCheck('perps', ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS.toLowerCase())).toEqual({
            chainId: ARBITRUM_CHAIN_ID,
            txType: FreeGasTxType.TokenTransfer,
            to: ARBITRUM_USDC_ADDRESS,
        });
    });

    it('skips swap routes, which target a router and carry swap fees', () => {
        expect(resolveTransferFreeGasCheck('predictions', 8453, BASE_USDC)).toBeNull();
        expect(resolveTransferFreeGasCheck('perps', 8453, BASE_USDC)).toBeNull();
        expect(resolveTransferFreeGasCheck('perps', 137, P_USDC_POLYGON_ADDRESS)).toBeNull();
    });

    it('skips native tokens and an unchosen destination', () => {
        expect(
            resolveTransferFreeGasCheck('perps', ARBITRUM_CHAIN_ID, '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'),
        ).toBeNull();
        expect(resolveTransferFreeGasCheck(null, ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS)).toBeNull();
    });
});
