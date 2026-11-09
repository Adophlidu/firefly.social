import { afterEach, describe, expect, it } from 'vitest';

import {
    clearBetDepositReturn,
    getBetDepositReturnPath,
    rememberBetDepositReturn,
} from '#/helpers/betDepositReturn.js';

describe('betDepositReturn', () => {
    afterEach(() => clearBetDepositReturn());

    it('has no return path for a deposit that did not start from the form', () => {
        expect(getBetDepositReturnPath()).toBeUndefined();
    });

    it('returns to the event with the form values', () => {
        rememberBetDepositReturn('/bet/event/market', { outcome: '1', amount: '10' }, 0);

        expect(getBetDepositReturnPath(1000)).toBe('/bet/event/market?outcome=1&amount=10');
    });

    it('escapes values so the path stays one URL', () => {
        rememberBetDepositReturn('/bet/event/market', { eventSlug: 'a&b=c' }, 0);

        expect(getBetDepositReturnPath(0)).toBe('/bet/event/market?eventSlug=a%26b%3Dc');
    });

    it('stops returning after 30 minutes', () => {
        rememberBetDepositReturn('/bet/event/market', {}, 0);

        expect(getBetDepositReturnPath(30 * 60 * 1000)).toBeDefined();
        expect(getBetDepositReturnPath(30 * 60 * 1000 + 1)).toBeUndefined();
    });

    it('forgets the return once the form is back', () => {
        rememberBetDepositReturn('/bet/event/market', {});
        clearBetDepositReturn();

        expect(getBetDepositReturnPath()).toBeUndefined();
    });
});
