import { BigNumber } from 'bignumber.js';
import { describe, expect, it } from 'vitest';

import {
    RENAISS_MAINNET_USDT,
    resolveCardsTransferToken,
    toSpendableCardsUsd,
} from '#/helpers/transfer/cardsTransfer.js';

const TESTNET_TOKEN = { symbol: 'MUSDC', address: '0x3d27000000000000000000000000000000958b', decimals: 18 };

describe('resolveCardsTransferToken', () => {
    it('uses the Safe funding token and chain once the account exists', () => {
        expect(
            resolveCardsTransferToken({ funding: { chainId: 97, token: TESTNET_TOKEN }, network: 'testnet' }),
        ).toEqual({ chainId: 97, address: TESTNET_TOKEN.address, symbol: 'MUSDC' });
    });

    it('falls back to BSC USDT on mainnet before the account exists', () => {
        expect(resolveCardsTransferToken({ funding: null, network: 'mainnet' })).toEqual(RENAISS_MAINNET_USDT);
        expect(RENAISS_MAINNET_USDT.chainId).toBe(56);
    });

    it('has no token on testnet before the account exists', () => {
        expect(resolveCardsTransferToken({ funding: undefined, network: 'testnet' })).toBeNull();
    });
});

describe('toSpendableCardsUsd', () => {
    it('cuts to whole cents without rounding up', () => {
        expect(toSpendableCardsUsd(new BigNumber('12.349999999999999999'))).toBe(12.34);
        expect(toSpendableCardsUsd('0.009')).toBe(0);
        expect(toSpendableCardsUsd('7')).toBe(7);
    });

    it('returns null when the balance is unknown', () => {
        expect(toSpendableCardsUsd(null)).toBeNull();
        expect(toSpendableCardsUsd(undefined)).toBeNull();
        expect(toSpendableCardsUsd('abc')).toBeNull();
    });

    it('clamps a negative balance to 0', () => {
        expect(toSpendableCardsUsd('-1')).toBe(0);
    });
});
