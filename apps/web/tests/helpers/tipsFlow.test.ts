import { getAddress } from 'viem';
import { describe, expect, it } from 'vitest';

import {
    isSameTipToken,
    pickDefaultTipToken,
    resolveInitialTipsRoute,
    resolveTipPresetAmount,
    TipsRoutePath,
    tipsPathForStep,
    tipsStepFromPath,
} from '#/helpers/tipsFlow.js';

describe('resolveInitialTipsRoute', () => {
    it('opens the empty state when the profile has no wallet', () => {
        expect(resolveInitialTipsRoute(0)).toBe('no-wallet');
    });

    it('opens on the amount form however many wallets the profile has', () => {
        expect(resolveInitialTipsRoute(1)).toBe('amount');
        expect(resolveInitialTipsRoute(8)).toBe('amount');
    });
});

describe('tips routes', () => {
    it('maps each step onto its modal path', () => {
        expect(tipsPathForStep('no-wallet')).toBe(TipsRoutePath.NO_AVAILABLE_WALLET);
        expect(tipsPathForStep('amount')).toBe(TipsRoutePath.AMOUNT);
        expect(tipsStepFromPath(TipsRoutePath.AMOUNT)).toBe('amount');
        expect(tipsStepFromPath(TipsRoutePath.SELECT_RECIPIENT)).toBe('recipient');
        expect(tipsStepFromPath(TipsRoutePath.SELECT_TOKEN)).toBe('token');
        expect(tipsStepFromPath(TipsRoutePath.SUCCESS)).toBeNull();
    });
});

describe('isSameTipToken', () => {
    const address = getAddress(`0x${'ab'.repeat(20)}`);

    it('matches the same token id on the same chain, ignoring checksum case', () => {
        expect(isSameTipToken({ id: address.toLowerCase(), chainId: 1 }, { id: address, chainId: 1 })).toBe(true);
    });

    it('rejects the same id on another chain', () => {
        expect(isSameTipToken({ id: address, chainId: 1 }, { id: address, chainId: 137 })).toBe(false);
    });

    it('rejects a malformed id instead of throwing', () => {
        expect(isSameTipToken({ id: 'not-an-address', chainId: 1 }, { id: address, chainId: 1 })).toBe(false);
    });
});

describe('pickDefaultTipToken', () => {
    it('picks the priced holding worth the most', () => {
        const usdc = { symbol: 'USDC', price: 1, amount: 10, usdValue: 10 };
        const arb = { symbol: 'ARB', price: 0.12, amount: 8, usdValue: 1 };
        expect(pickDefaultTipToken([arb, usdc])).toBe(usdc);
    });

    it('skips tokens without a price, without a balance, and custom tokens', () => {
        const unpriced = { price: 0, amount: 100, usdValue: 0 };
        const empty = { price: 1, amount: 0, usdValue: 0 };
        const custom = { price: 1, amount: 100, usdValue: 100, custom: true };
        const eth = { price: '3000', amount: 0.001, usdValue: 3 };
        expect(pickDefaultTipToken([unpriced, empty, custom, eth])).toBe(eth);
    });

    it('returns null when nothing qualifies', () => {
        expect(pickDefaultTipToken([])).toBeNull();
        expect(pickDefaultTipToken([{ price: 0, amount: 1, usdValue: 0 }])).toBeNull();
    });
});

describe('resolveTipPresetAmount', () => {
    it('shows two decimals for amounts of one token or more', () => {
        expect(resolveTipPresetAmount(5, 1, 6)).toBe('5.00');
        expect(resolveTipPresetAmount(50, 0.9994, 6)).toBe('50.03');
    });

    it('keeps four significant digits for fractions of a token', () => {
        expect(resolveTipPresetAmount(5, 3061.5, 18)).toBe('0.001633');
    });

    it('never exceeds the token decimals', () => {
        expect(resolveTipPresetAmount(1, 97000, 8)).toBe('0.00001031');
        expect(resolveTipPresetAmount(5, 1, 0)).toBe('5');
    });

    it('returns an empty amount when the token has no usable price', () => {
        expect(resolveTipPresetAmount(5, 0)).toBe('');
        expect(resolveTipPresetAmount(5, undefined)).toBe('');
        expect(resolveTipPresetAmount(5, 'abc')).toBe('');
    });
});
