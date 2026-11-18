import { ETH_NATIVE_TOKEN_ADDRESS, ETH_ZERO_ADDRESS, SOL_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';
import { describe, expect, it } from 'vitest';

import { resolveSwapUrlPair } from '#/helpers/swap/resolveSwapUrlPair.js';

const WRAPPED_SOL_ADDRESS = 'So11111111111111111111111111111111111111112';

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

    it('canonicalizes a wrapped-SOL pay address to the native sentinel', () => {
        const pair = resolveSwapUrlPair({
            chain: '501',
            from: WRAPPED_SOL_ADDRESS,
            to: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        });

        expect(pair?.from).toEqual({ address: SOL_NATIVE_TOKEN_ADDRESS, chainId: 501 });
        expect(pair?.to).toEqual({ address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', chainId: 501 });
    });

    it('canonicalizes a wrapped-SOL receive address to the native sentinel', () => {
        const pair = resolveSwapUrlPair({
            chain: '501',
            from: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
            to: WRAPPED_SOL_ADDRESS,
        });

        expect(pair?.from).toEqual({ address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', chainId: 501 });
        expect(pair?.to).toEqual({ address: SOL_NATIVE_TOKEN_ADDRESS, chainId: 501 });
    });

    it('maps an EVM zero-address pay token onto the chain native token', () => {
        const pair = resolveSwapUrlPair({
            chain: '1',
            from: ETH_ZERO_ADDRESS,
            to: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
        });

        expect(pair?.from).toEqual({ address: ETH_NATIVE_TOKEN_ADDRESS, chainId: 1 });
    });

    it('rejects an incomplete or invalid pair without a valid source chain', () => {
        expect(resolveSwapUrlPair({ toChain: '1', to: '0x2222222222222222222222222222222222222222' })).toBeNull();
        expect(resolveSwapUrlPair({ chain: 'invalid', from: '0x1', to: '0x2' })).toBeNull();
    });
});
