import { describe, expect, test } from 'vitest';

import { matchesInternalLensHandle, resolveInternalLensHandle } from '#/helpers/resolveInternalLensHandle.js';

describe('resolveInternalLensHandle', () => {
    test('derives the lower-cased ff-<uid> handle for a uid', () => {
        expect(resolveInternalLensHandle('123')).toBe('ff-123');
    });

    test('lower-cases a uid that contains uppercase characters', () => {
        expect(resolveInternalLensHandle('AbC-xyz')).toBe('ff-abc-xyz');
    });

    test('returns undefined for an empty string', () => {
        expect(resolveInternalLensHandle('')).toBeUndefined();
    });

    test('returns undefined for null/undefined input', () => {
        expect(resolveInternalLensHandle(null)).toBeUndefined();
        expect(resolveInternalLensHandle(undefined)).toBeUndefined();
    });
});

describe('matchesInternalLensHandle', () => {
    test('matches the bare ff-<uid> handle', () => {
        expect(matchesInternalLensHandle('ff-123', '123')).toBe(true);
    });

    test('matches the `.lens` namespace-suffixed handle', () => {
        expect(matchesInternalLensHandle('ff-123.lens', '123')).toBe(true);
    });

    test('matches the `lens/` full-handle prefix', () => {
        expect(matchesInternalLensHandle('lens/ff-123', '123')).toBe(true);
        expect(matchesInternalLensHandle('lens/ff-123.lens', '123')).toBe(true);
    });

    test('is case-insensitive', () => {
        expect(matchesInternalLensHandle('FF-123.LENS', '123')).toBe(true);
    });

    test('does not match a different handle', () => {
        expect(matchesInternalLensHandle('alice.lens', '123')).toBe(false);
        expect(matchesInternalLensHandle('ff-999.lens', '123')).toBe(false);
    });

    test('returns false without a uid or handle', () => {
        expect(matchesInternalLensHandle('ff-123.lens', null)).toBe(false);
        expect(matchesInternalLensHandle(null, '123')).toBe(false);
        expect(matchesInternalLensHandle(undefined, '123')).toBe(false);
    });

    // FW-8165: the backend bakes `ff-<uid>` (or `ff1-<uid>` … `ff9-<uid>` on
    // collision) into the managed Lens account at creation time, and that uid can
    // no longer match the account's current display uid after a uid-algorithm
    // change. Match the reserved shape regardless of the passed uid.
    test('matches the reserved ff-<uid> shape even when the uid diverges', () => {
        expect(matchesInternalLensHandle('ff-2276548793', '1544180057')).toBe(true);
        expect(matchesInternalLensHandle('lens/ff-2276548793.lens', '1544180057')).toBe(true);
        expect(matchesInternalLensHandle('FF-2276548793', undefined)).toBe(true);
    });

    test('matches the ff1- … ff9- collision-fallback shape', () => {
        expect(matchesInternalLensHandle('ff3-2276548793', null)).toBe(true);
    });

    test('does not match vanity ff- handles below the uid digit floor', () => {
        expect(matchesInternalLensHandle('ff-42', null)).toBe(false);
        expect(matchesInternalLensHandle('ffdao-2276548793', null)).toBe(false);
    });
});
