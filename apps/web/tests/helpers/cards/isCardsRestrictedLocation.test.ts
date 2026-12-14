import { describe, expect, it } from 'vitest';

import { isCardsRestrictedLocation } from '#/helpers/cards/isCardsRestrictedLocation.js';

describe('isCardsRestrictedLocation', () => {
    it('is true for a listed country', () => {
        expect(isCardsRestrictedLocation({ country: 'US', region: 'CA' })).toBe(true);
        expect(isCardsRestrictedLocation({ country: 'RU', region: null })).toBe(true);
    });

    it('is true for a Balkans country', () => {
        expect(isCardsRestrictedLocation({ country: 'RS', region: null })).toBe(true);
        expect(isCardsRestrictedLocation({ country: 'XK', region: null })).toBe(true);
    });

    it('ignores the case of the codes', () => {
        expect(isCardsRestrictedLocation({ country: 'gb', region: null })).toBe(true);
        expect(isCardsRestrictedLocation({ country: 'ua', region: '43' })).toBe(true);
    });

    it('is true for a listed Ukrainian region and false for the rest of Ukraine', () => {
        for (const region of ['43', '40', '14', '09', '65', '23']) {
            expect(isCardsRestrictedLocation({ country: 'UA', region })).toBe(true);
        }
        expect(isCardsRestrictedLocation({ country: 'UA', region: '30' })).toBe(false);
        expect(isCardsRestrictedLocation({ country: 'UA', region: null })).toBe(false);
    });

    it('is true when the country is unknown', () => {
        expect(isCardsRestrictedLocation(null)).toBe(true);
        expect(isCardsRestrictedLocation({ country: null, region: null })).toBe(true);
        expect(isCardsRestrictedLocation({ country: '', region: '43' })).toBe(true);
    });

    it('is false for a country outside the list', () => {
        expect(isCardsRestrictedLocation({ country: 'JP', region: '13' })).toBe(false);
        expect(isCardsRestrictedLocation({ country: 'DE', region: null })).toBe(false);
    });
});
