import { describe, expect, it } from 'vitest';

import {
    isRecipientRowVisible,
    summarizeRecipientPreflight,
    type RecipientPreflight,
} from '#/helpers/send/recipientRowVisibility.js';

function preflight(overrides: Partial<RecipientPreflight>): RecipientPreflight {
    return {
        needsWalletLookup: true,
        isPending: false,
        isError: false,
        hasWallet: false,
        ...overrides,
    };
}

describe('isRecipientRowVisible', () => {
    it('shows a row that already carries an address', () => {
        expect(isRecipientRowVisible(preflight({ needsWalletLookup: false, isPending: true }))).toBe(true);
    });

    it('hides a row while profileinfo is in flight', () => {
        expect(isRecipientRowVisible(preflight({ isPending: true, hasWallet: undefined }))).toBe(false);
    });

    it('hides a row once profileinfo confirms there is no wallet', () => {
        expect(isRecipientRowVisible(preflight({ hasWallet: false }))).toBe(false);
    });

    it('shows a row once profileinfo confirms a wallet', () => {
        expect(isRecipientRowVisible(preflight({ hasWallet: true }))).toBe(true);
    });

    it('keeps a row when the lookup errors', () => {
        expect(isRecipientRowVisible(preflight({ isError: true, isPending: false }))).toBe(true);
    });
});

describe('summarizeRecipientPreflight', () => {
    it('treats a page of only hidden rows as empty once every lookup has settled', () => {
        expect(summarizeRecipientPreflight([preflight({ hasWallet: false }), preflight({ hasWallet: false })])).toEqual(
            { visibleIndexes: [], isPending: false },
        );
    });

    it('stays pending while a hidden page still has a lookup in flight', () => {
        expect(
            summarizeRecipientPreflight([
                preflight({ hasWallet: false }),
                preflight({ isPending: true, hasWallet: undefined }),
            ]),
        ).toEqual({ visibleIndexes: [], isPending: true });
    });

    it('keeps the rows that are visible and ignores a disabled lookup on an addressed row', () => {
        expect(
            summarizeRecipientPreflight([
                preflight({ needsWalletLookup: false, isPending: true }),
                preflight({ hasWallet: false }),
                preflight({ isError: true }),
            ]),
        ).toEqual({ visibleIndexes: [0, 2], isPending: false });
    });
});
