import { describe, expect, it } from 'vitest';

import { resolveIsDarkMode } from '@/helpers/resolveIsDarkMode.js';

describe('resolveIsDarkMode', () => {
    it('uses the persisted theme mode when available', () => {
        expect(resolveIsDarkMode('dark', 'light', false)).toBe(true);
        expect(resolveIsDarkMode('light', 'dark', true)).toBe(false);
    });

    it('uses the operating system for follow-system mode', () => {
        expect(resolveIsDarkMode('default', 'light', true)).toBe(true);
        expect(resolveIsDarkMode('default', 'dark', false)).toBe(false);
    });

    it('uses the host theme while wallet storage is unavailable', () => {
        expect(resolveIsDarkMode(undefined, 'dark', false)).toBe(true);
        expect(resolveIsDarkMode(undefined, 'light', true)).toBe(false);
    });

    it('falls back to the operating system without a host theme', () => {
        expect(resolveIsDarkMode(undefined, '', true)).toBe(true);
        expect(resolveIsDarkMode(undefined, '', false)).toBe(false);
    });
});
