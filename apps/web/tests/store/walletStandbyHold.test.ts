import { afterEach, describe, expect, test } from 'vitest';

import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { applyWalletBusy, clearWalletStandbyHolds } from '#/store/walletStandbyHold.js';

const pending = () => useFireflyWalletStore.getState().pendingRequests;

afterEach(() => clearWalletStandbyHolds());

describe('walletStandbyHold', () => {
    test('a busy wallet counts as a pending request until it says it is free', () => {
        applyWalletBusy({ busy: true, reason: 'pin-code' });
        applyWalletBusy({ busy: true, reason: 'cards-transfer' });
        expect(pending()).toBe(2);

        applyWalletBusy({ busy: false, reason: 'pin-code' });
        expect(pending()).toBe(1);
        applyWalletBusy({ busy: false, reason: 'cards-transfer' });
        expect(pending()).toBe(0);
    });

    test('a release without a hold is ignored', () => {
        applyWalletBusy({ busy: false, reason: 'pin-code' });
        expect(pending()).toBe(0);
    });

    test('a fresh iframe clears the holds its predecessor left behind', () => {
        applyWalletBusy({ busy: true, reason: 'cards-transfer' });
        applyWalletBusy({ busy: true, reason: 'pin-code' });
        clearWalletStandbyHolds();
        expect(pending()).toBe(0);
    });
});
