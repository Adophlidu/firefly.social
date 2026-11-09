import { getAddress } from 'viem';
import { describe, expect, it } from 'vitest';

import {
    isSameTipToken,
    isTipsStepReached,
    resolveInitialTipsRoute,
    TipsRoutePath,
    tipsPathForStep,
    tipsStepFromPath,
} from '#/helpers/tipsFlow.js';

describe('resolveInitialTipsRoute', () => {
    it('opens the empty state when the profile has no wallet', () => {
        expect(resolveInitialTipsRoute(0)).toBe('no-wallet');
    });

    it('asks which wallet receives the tip when there is more than one', () => {
        expect(resolveInitialTipsRoute(2)).toBe('recipient');
    });

    it('starts on the token step for a single wallet', () => {
        expect(resolveInitialTipsRoute(1)).toBe('token');
    });
});

describe('isTipsStepReached', () => {
    it('lights only the first step while choosing a recipient', () => {
        expect(isTipsStepReached('recipient', 'recipient')).toBe(true);
        expect(isTipsStepReached('token', 'recipient')).toBe(false);
        expect(isTipsStepReached('amount', 'recipient')).toBe(false);
    });

    it('lights the steps up to the current one', () => {
        expect(isTipsStepReached('recipient', 'token')).toBe(true);
        expect(isTipsStepReached('token', 'token')).toBe(true);
        expect(isTipsStepReached('amount', 'token')).toBe(false);
        expect(isTipsStepReached('amount', 'amount')).toBe(true);
    });
});

describe('tips routes', () => {
    it('maps each step onto its modal path', () => {
        expect(tipsPathForStep('no-wallet')).toBe(TipsRoutePath.NO_AVAILABLE_WALLET);
        expect(tipsPathForStep('recipient')).toBe(TipsRoutePath.SELECT_RECIPIENT);
        expect(tipsPathForStep('token')).toBe(TipsRoutePath.SELECT_TOKEN);
        expect(tipsPathForStep('amount')).toBe(TipsRoutePath.AMOUNT);
        expect(tipsStepFromPath(TipsRoutePath.AMOUNT)).toBe('amount');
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
