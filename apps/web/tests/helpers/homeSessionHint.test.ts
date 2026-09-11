// @vitest-environment jsdom

import { createHash } from 'node:crypto';

import { afterEach, describe, expect, test, vi } from 'vitest';

import {
    HOME_SESSION_HINT_COOKIE,
    HOME_SESSION_HINT_INIT_SCRIPT,
    HOME_SESSION_HINT_INIT_SCRIPT_CSP_HASH,
    HOME_SESSION_HINT_MAX_AGE_SECONDS,
    parseHomeSessionHint,
    resolveHomeSessionHint,
    serializeHomeSessionHintCookie,
    writeHomeSessionHint,
} from '#/helpers/homeSessionHint.js';

describe('home session hint', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        delete document.documentElement.dataset.session;
    });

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

    // The pre-paint script only runs once, so an in-page login or logout has to move the CSS gate.
    test('marks the document element when a session starts in-page', () => {
        writeHomeSessionHint('1');

        expect(document.documentElement.dataset.session).toBe('1');
    });

    test('clears the mark on the document element when the session ends in-page', () => {
        writeHomeSessionHint('1');
        writeHomeSessionHint('0');

        expect(document.documentElement.dataset.session).toBeUndefined();
    });
});

describe('home session hint init script', () => {
    afterEach(() => {
        writeHomeSessionHint('0');
        delete document.documentElement.dataset.session;
    });

    function runInitScript() {
        // Execute the exact string the layout embeds, so the cookie regex is covered too.
        new Function(HOME_SESSION_HINT_INIT_SCRIPT)();
    }

    test('reads the session hint cookie', () => {
        expect(HOME_SESSION_HINT_INIT_SCRIPT).toContain(`${HOME_SESSION_HINT_COOKIE}=`);
        expect(HOME_SESSION_HINT_INIT_SCRIPT).toContain('document.cookie');
    });

    test('marks the document only when a session hint exists', () => {
        writeHomeSessionHint('1');
        runInitScript();
        expect(document.documentElement.dataset.session).toBe('1');
    });

    test('leaves the document unmarked for signed-out and unknown visitors', () => {
        writeHomeSessionHint('0');
        runInitScript();
        expect(document.documentElement.dataset.session).toBeUndefined();
    });

    test('matches the CSP hash the proxy serves', () => {
        const digest = createHash('sha256').update(HOME_SESSION_HINT_INIT_SCRIPT).digest('base64');
        expect(HOME_SESSION_HINT_INIT_SCRIPT_CSP_HASH).toBe(`'sha256-${digest}'`);
    });
});
