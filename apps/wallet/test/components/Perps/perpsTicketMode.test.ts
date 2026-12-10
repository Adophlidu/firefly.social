/// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from 'vitest';

import {
    readStoredPerpsTicketMode,
    resolvePerpsTicketMode,
    storePerpsTicketMode,
} from '#/components/Perps/perpsTicketMode.js';

beforeEach(() => {
    window.localStorage.clear();
});

describe('perps ticket mode', () => {
    it('remembers the mode the user picked', () => {
        expect(readStoredPerpsTicketMode()).toBeNull();
        storePerpsTicketMode('advanced');
        expect(readStoredPerpsTicketMode()).toBe('advanced');
        storePerpsTicketMode('simple');
        expect(readStoredPerpsTicketMode()).toBe('simple');
    });

    it('ignores a stored value it does not know', () => {
        window.localStorage.setItem('firefly-perps-ticket-mode', 'pro');
        expect(readStoredPerpsTicketMode()).toBeNull();
    });

    it('defaults to Simple for a user who does not trade yet and keeps a stored choice', () => {
        const base = { stored: null, isTrading: false, accountFailed: false, wantsLimitOrder: false };
        expect(resolvePerpsTicketMode(base)).toBe('simple');
        expect(resolvePerpsTicketMode({ ...base, isTrading: true })).toBe('advanced');
        expect(resolvePerpsTicketMode({ ...base, stored: 'simple', isTrading: true })).toBe('simple');
        expect(resolvePerpsTicketMode({ ...base, stored: 'advanced' })).toBe('advanced');
    });

    it('waits for the account instead of guessing, and falls back to Advanced when it fails', () => {
        const base = { stored: null, isTrading: undefined, accountFailed: false, wantsLimitOrder: false };
        expect(resolvePerpsTicketMode(base)).toBeNull();
        expect(resolvePerpsTicketMode({ ...base, accountFailed: true })).toBe('advanced');
        expect(resolvePerpsTicketMode({ ...base, stored: 'simple' })).toBe('simple');
    });

    it('shows Advanced for a limit intent even when Simple is stored', () => {
        expect(
            resolvePerpsTicketMode({ stored: 'simple', isTrading: false, accountFailed: false, wantsLimitOrder: true }),
        ).toBe('advanced');
        expect(
            resolvePerpsTicketMode({ stored: null, isTrading: undefined, accountFailed: false, wantsLimitOrder: true }),
        ).toBe('advanced');
    });
});
