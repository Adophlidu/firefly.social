import { describe, expect, it } from 'vitest';

import { arbUsdcTokenFallback } from '#/constants/hyperliquid.js';
import { resolveEoaDepositToken } from '#/helpers/transfer/resolveEoaDepositToken.js';
import type { SwapToken } from '#/providers/swap/types.js';

const PICK = { address: '0x0000000000000000000000000000000000000c01', chainId: 8453 } as unknown as SwapToken;

describe('resolveEoaDepositToken', () => {
    it('spends the Tokens pick on a leg out of the hub', () => {
        expect(resolveEoaDepositToken({ from: 'tokens', to: 'perps' }, PICK)).toBe(PICK);
        expect(resolveEoaDepositToken({ from: 'tokens', to: null }, null)).toBeUndefined();
    });

    it('spends Arbitrum USDC on every other leg', () => {
        expect(resolveEoaDepositToken({ from: 'perps', to: 'predictions' }, PICK)).toBe(arbUsdcTokenFallback);
        expect(resolveEoaDepositToken({ from: 'predictions', to: 'tokens' }, null)).toBe(arbUsdcTokenFallback);
    });
});
