import { afterEach, describe, expect, it, vi } from 'vitest';

import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import {
    isEnabledTransferAccount,
    isTransferAccount,
    isValidTransferPair,
    swapTransferPair,
    transferCandidates,
    transferPairStorageKey,
} from '#/helpers/transfer/routeMatrix.js';

describe('transferCandidates', () => {
    it('excludes the other side and perps when the feature is off', () => {
        expect(transferCandidates('tokens', true)).toEqual(['predictions', 'perps']);
        expect(transferCandidates('tokens', false)).toEqual(['predictions']);
        expect(transferCandidates(null, false)).toEqual(['tokens', 'predictions']);
    });

    it('offers every account when nothing is picked on the other side', () => {
        expect(transferCandidates(null, true)).toEqual(['tokens', 'predictions', 'perps']);
    });
});

describe('isTransferAccount', () => {
    it('accepts the three sub-accounts and rejects anything else', () => {
        expect(isTransferAccount('tokens')).toBe(true);
        expect(isTransferAccount('predictions')).toBe(true);
        expect(isTransferAccount('perps')).toBe(true);
        expect(isTransferAccount('solana')).toBe(false);
        expect(isTransferAccount(undefined)).toBe(false);
        expect(isTransferAccount(null)).toBe(false);
    });
});

function setPerpsEnabled(enabled: boolean) {
    vi.spyOn(getTransferAccountDescriptor('perps'), 'isEnabled').mockReturnValue(enabled);
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('isEnabledTransferAccount', () => {
    it('rejects unknown accounts and Perps while its flag is off', () => {
        setPerpsEnabled(true);
        expect(isEnabledTransferAccount('perps')).toBe(true);
        setPerpsEnabled(false);
        expect(isEnabledTransferAccount('perps')).toBe(false);
        expect(isEnabledTransferAccount('tokens')).toBe(true);
        expect(isEnabledTransferAccount('predictions')).toBe(true);
        expect(isEnabledTransferAccount('solana')).toBe(false);
        expect(isEnabledTransferAccount(undefined)).toBe(false);
    });
});

describe('isValidTransferPair', () => {
    it('accepts all six legs', () => {
        setPerpsEnabled(true);
        expect(isValidTransferPair('tokens', 'predictions')).toBe(true);
        expect(isValidTransferPair('tokens', 'perps')).toBe(true);
        expect(isValidTransferPair('predictions', 'tokens')).toBe(true);
        expect(isValidTransferPair('predictions', 'perps')).toBe(true);
        expect(isValidTransferPair('perps', 'tokens')).toBe(true);
        expect(isValidTransferPair('perps', 'predictions')).toBe(true);
    });

    it('rejects same-account and missing sides', () => {
        expect(isValidTransferPair('tokens', 'tokens')).toBe(false);
        expect(isValidTransferPair('tokens', undefined)).toBe(false);
        expect(isValidTransferPair(null, 'perps')).toBe(false);
    });

    it('rejects a Perps side while the Perps flag is off', () => {
        setPerpsEnabled(false);
        expect(isValidTransferPair('tokens', 'perps')).toBe(false);
        expect(isValidTransferPair('perps', 'tokens')).toBe(false);
        expect(isValidTransferPair('tokens', 'predictions')).toBe(true);
    });
});

describe('swapTransferPair', () => {
    it('flips the direction', () => {
        expect(swapTransferPair({ from: 'tokens', to: 'perps' })).toEqual({ from: 'perps', to: 'tokens' });
    });
});

describe('transferPairStorageKey', () => {
    it('namespaces per pair', () => {
        expect(transferPairStorageKey({ from: 'tokens', to: 'predictions' })).toBe(
            'firefly-transfer-token:tokens:predictions',
        );
    });
});
