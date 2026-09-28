import { describe, expect, it } from 'vitest';

import { resolveAccountSendRoute, resolveTransferPair } from '#/components/FireflyWallet/accountActions';

describe('resolveAccountSendRoute', () => {
    it('maps each account onto its send/withdraw route', () => {
        expect(resolveAccountSendRoute('tokens')).toBe('/send/tokens');
        expect(resolveAccountSendRoute('predictions')).toBe('/bet/withdraw');
        expect(resolveAccountSendRoute('perps')).toBe('/perps/withdraw');
    });
});

describe('resolveTransferPair', () => {
    it('picks highest-USD → lowest-USD without an anchor (home)', () => {
        expect(resolveTransferPair({ tokens: '100', predictions: '5', perps: '40' }, true)).toEqual({
            from: 'tokens',
            to: 'predictions',
        });
        expect(resolveTransferPair({ tokens: '5', predictions: '100', perps: '40' }, true)).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
        expect(resolveTransferPair({ tokens: '5', predictions: '40', perps: '100' }, true)).toEqual({
            from: 'perps',
            to: 'tokens',
        });
    });

    it('keeps the stable tokens → perps order when all values tie or are unreadable', () => {
        // The descending sort is stable, so a full tie keeps the declared
        // account order and picks its ends — the pre-existing home behavior.
        expect(resolveTransferPair({ tokens: '10', predictions: '10', perps: '10' }, true)).toEqual({
            from: 'tokens',
            to: 'perps',
        });
        expect(resolveTransferPair({ tokens: undefined, predictions: undefined, perps: undefined }, true)).toEqual({
            from: 'tokens',
            to: 'perps',
        });
    });

    it('anchors from the given account and picks the lowest-USD of the others', () => {
        expect(resolveTransferPair({ tokens: '100', predictions: '5', perps: '40' }, true, 'tokens')).toEqual({
            from: 'tokens',
            to: 'predictions',
        });
        expect(resolveTransferPair({ tokens: '5', predictions: '100', perps: '40' }, true, 'predictions')).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
        expect(resolveTransferPair({ tokens: '100', predictions: '5', perps: '40' }, true, 'perps')).toEqual({
            from: 'perps',
            to: 'predictions',
        });
    });

    it('falls back to anchor → tokens (tokens → predictions when anchored on tokens) on ties', () => {
        expect(resolveTransferPair({ tokens: '10', predictions: '10', perps: '10' }, true, 'perps')).toEqual({
            from: 'perps',
            to: 'tokens',
        });
        expect(resolveTransferPair({ tokens: '10', predictions: '10', perps: '10' }, true, 'predictions')).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
        expect(resolveTransferPair({ tokens: '10', predictions: '10', perps: '10' }, true, 'tokens')).toEqual({
            from: 'tokens',
            to: 'predictions',
        });
    });

    it('treats unreadable values as 0, not as ties with a readable value', () => {
        expect(resolveTransferPair({ tokens: '10', predictions: undefined, perps: '5' }, true, 'tokens')).toEqual({
            from: 'tokens',
            to: 'predictions',
        });
        expect(resolveTransferPair({ tokens: '0', predictions: '5', perps: '0' }, true, 'predictions')).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
    });

    it('drops perps when the feature is off, including as the anchor', () => {
        expect(resolveTransferPair({ tokens: '5', predictions: '10', perps: '100' }, false)).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
        expect(resolveTransferPair({ tokens: '5', predictions: '10', perps: '100' }, false, 'perps')).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
        expect(resolveTransferPair({ tokens: '5', predictions: '10', perps: '100' }, false, 'tokens')).toEqual({
            from: 'tokens',
            to: 'predictions',
        });
    });
});
