import { ETH_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';
import { describe, expect, it } from 'vitest';

import { resolveSwapUrlPair } from '#/helpers/swap/resolveSwapUrlPair.js';

describe('resolveSwapUrlPair', () => {
    it('fills the missing side of a single-token URL from the chain defaults', () => {
        const pair = resolveSwapUrlPair({
            chain: '1',
            from: '0x1111111111111111111111111111111111111111',
        });

        expect(pair?.from).toEqual({
            address: '0x1111111111111111111111111111111111111111',
            chainId: 1,
        });
        expect(pair?.to.token?.symbol).toBe('USDC');
    });

    it('uses the stablecoin default when a receive-only URL requests the native token', () => {
        const pair = resolveSwapUrlPair({ chain: '1', to: ETH_NATIVE_TOKEN_ADDRESS });

        expect(pair?.from.token?.symbol).toBe('USDC');
        expect(pair?.to).toEqual({ address: ETH_NATIVE_TOKEN_ADDRESS, chainId: 1 });
    });

    it('rejects an incomplete or invalid pair without a valid source chain', () => {
        expect(resolveSwapUrlPair({ toChain: '1', to: '0x2222222222222222222222222222222222222222' })).toBeNull();
        expect(resolveSwapUrlPair({ chain: 'invalid', from: '0x1', to: '0x2' })).toBeNull();
    });
});
