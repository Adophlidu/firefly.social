import { NetworkType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { multichainTokenKey } from '#/helpers/send/multichainTokenKeys.js';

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
