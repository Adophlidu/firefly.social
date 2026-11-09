import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { dismissEmailReminder, isEmailReminderDismissed } from '#/helpers/emailReminderDismissed.js';

function createStorage() {
    const map = new Map<string, string>();
    return {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => void map.set(key, value),
    };
}

describe('email reminder dismissal', () => {
    beforeEach(() => {
        vi.stubGlobal('window', { localStorage: createStorage() });
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('keeps the dismissal per account', () => {
        dismissEmailReminder('a');

        expect(isEmailReminderDismissed('a')).toBe(true);
        expect(isEmailReminderDismissed('b')).toBe(false);
    });

    it('returns not dismissed without storage', () => {
        vi.stubGlobal('window', undefined);

        dismissEmailReminder('a');
        expect(isEmailReminderDismissed('a')).toBe(false);
    });
});
