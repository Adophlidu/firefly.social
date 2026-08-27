// @vitest-environment jsdom

import { afterEach, describe, expect, test, vi } from 'vitest';

import {
    HOME_SESSION_HINT_MAX_AGE_SECONDS,
    parseHomeSessionHint,
    resolveHomeSessionHint,
    serializeHomeSessionHintCookie,
    writeHomeSessionHint,
} from '#/helpers/homeSessionHint.js';

describe('home session hint', () => {
    afterEach(() => vi.restoreAllMocks());

    test.each([
        ['0', '0'],
        ['1', '1'],
        [undefined, undefined],
        ['', undefined],
        ['true', undefined],
    ] as const)('parses %s as %s', (input, output) => {
        expect(parseHomeSessionHint(input)).toBe(output);
    });

    test('does not claim the user is signed out before persistence hydrates', () => {
        expect(resolveHomeSessionHint(false, false)).toBeUndefined();
        expect(resolveHomeSessionHint(false, true)).toBeUndefined();
        expect(resolveHomeSessionHint(true, false)).toBe('0');
        expect(resolveHomeSessionHint(true, true)).toBe('1');
    });

    test('serializes a host-only non-HttpOnly cookie with the required lifetime', () => {
        expect(serializeHomeSessionHintCookie('1', false)).toBe(
            `firefly_session_hint=1; Path=/; SameSite=Lax; Max-Age=${HOME_SESSION_HINT_MAX_AGE_SECONDS}`,
        );
        expect(serializeHomeSessionHintCookie('0', true)).toBe(
            `firefly_session_hint=0; Path=/; SameSite=Lax; Max-Age=${HOME_SESSION_HINT_MAX_AGE_SECONDS}; Secure`,
        );
    });

    test('does not let a rejected cookie write interrupt auth cleanup', () => {
        vi.spyOn(Document.prototype, 'cookie', 'set').mockImplementation(() => {
            throw new DOMException('Cookies are unavailable.', 'SecurityError');
        });

        expect(writeHomeSessionHint('0')).toBe(false);
    });

    test('reports whether the written cookie is observable by the server', () => {
        expect(writeHomeSessionHint('1')).toBe(true);
        expect(document.cookie).toContain('firefly_session_hint=1');
    });
});
