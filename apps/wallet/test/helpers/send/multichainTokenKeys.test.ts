import { NetworkType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { multichainTokenKey, resolveMultichainTokenKeys } from '#/helpers/send/multichainTokenKeys.js';

const ETH = NetworkType.Ethereum;
const SOL = NetworkType.Solana;

describe('multichainTokenKey', () => {
    it('groups by network family and case-insensitive symbol', () => {
        expect(multichainTokenKey({ chainId: 1, symbol: 'USDC', networkType: ETH })).toBe(
            multichainTokenKey({ chainId: 8453, symbol: 'usdc', networkType: ETH }),
        );
        expect(multichainTokenKey({ chainId: 1, symbol: 'USDC', networkType: ETH })).not.toBe(
            multichainTokenKey({ chainId: 101, symbol: 'USDC', networkType: SOL }),
        );
    });
});

describe('resolveMultichainTokenKeys', () => {
    it('flags assets spanning more than one chain', () => {
        const keys = resolveMultichainTokenKeys([
            { chainId: 1, symbol: 'USDC', networkType: ETH },
            { chainId: 8453, symbol: 'USDC', networkType: ETH },
            { chainId: 1, symbol: 'UNI', networkType: ETH },
        ]);
        expect(keys.has(multichainTokenKey({ chainId: 1, symbol: 'USDC', networkType: ETH }))).toBe(true);
        expect(keys.has(multichainTokenKey({ chainId: 1, symbol: 'UNI', networkType: ETH }))).toBe(false);
    });

    it('does not flag the same asset repeated on one chain', () => {
        const keys = resolveMultichainTokenKeys([
            { chainId: 137, symbol: 'USDC', networkType: ETH },
            { chainId: 137, symbol: 'USDC', networkType: ETH },
        ]);
        expect(keys.size).toBe(0);
    });
});
