import { describe, expect, test } from 'vitest';

import {
    type PerpsCommentAssetPosition,
    mapPerpsPositionToCommentPosition,
    pickPerpsPosition,
} from '#/helpers/perps/perpsPositionToCommentPosition.js';

function makePosition(coin: string, overrides: Partial<PerpsCommentAssetPosition['position']> = {}) {
    return {
        position: {
            coin,
            szi: '0.5',
            positionValue: '50000',
            leverage: { value: '40' },
            ...overrides,
        },
    };
}

describe('pickPerpsPosition', () => {
    test('returns null when no dex holds the coin', () => {
        expect(pickPerpsPosition([makePosition('ETH')], 'BTC')).toBeNull();
        expect(pickPerpsPosition([], 'BTC')).toBeNull();
    });

    test('picks the coin position with the largest positionValue across dexes', () => {
        const small = makePosition('BTC', { positionValue: '120' });
        const large = makePosition('BTC', { positionValue: '50000' });
        expect(pickPerpsPosition([small, makePosition('ETH'), large], 'BTC')).toBe(large);
    });

    test('skips entries with a non-finite positionValue', () => {
        const bad = makePosition('BTC', { positionValue: 'n/a' });
        const good = makePosition('BTC', { positionValue: '1' });
        expect(pickPerpsPosition([bad, good], 'BTC')).toBe(good);
    });
});

describe('mapPerpsPositionToCommentPosition', () => {
    test('maps szi/leverage/notional onto the firefly.position perps snapshot', () => {
        expect(mapPerpsPositionToCommentPosition(makePosition('BTC'))).toEqual({
            schema: 1,
            kind: 'perps',
            coin: 'BTC',
            leverage: 40,
            side: 'long',
            usdValue: 50000,
        });
    });

    test('negative szi is a short', () => {
        expect(mapPerpsPositionToCommentPosition(makePosition('ETH', { szi: '-2' })).side).toBe('short');
    });

    test('zero szi counts as long (>= 0)', () => {
        expect(mapPerpsPositionToCommentPosition(makePosition('ETH', { szi: '0' })).side).toBe('long');
    });

    test('isolated pair coins map to their base symbol (quote:first, base:last)', () => {
        expect(mapPerpsPositionToCommentPosition(makePosition('USDC:kPEPE')).coin).toBe('kPEPE');
    });

    test('a non-numeric leverage collapses to 0 instead of NaN', () => {
        expect(mapPerpsPositionToCommentPosition(makePosition('BTC', { leverage: { value: 'n/a' } })).leverage).toBe(0);
    });
});
