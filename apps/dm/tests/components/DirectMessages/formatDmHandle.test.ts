import { describe, expect, test } from 'vitest';

import { formatDmHandle } from '#/components/DirectMessages/formatDmHandle.js';

describe('formatDmHandle', () => {
    test('prefixes a Lens handle with @', () => {
        expect(formatDmHandle('vitalik.lens')).toBe('@vitalik.lens');
    });

    test('formats a wallet-address fallback as a short address instead of an @handle', () => {
        const formatted = formatDmHandle('0x1234567890abcdef1234567890abcdef12345678');

        expect(formatted.startsWith('@')).toBe(false);
        expect(formatted).toContain('0x1234');
    });

    test('returns an empty string for a missing handle', () => {
        expect(formatDmHandle(undefined)).toBe('');
        expect(formatDmHandle(null)).toBe('');
        expect(formatDmHandle('   ')).toBe('');
    });
});
