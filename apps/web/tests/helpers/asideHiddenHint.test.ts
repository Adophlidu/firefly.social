// @vitest-environment jsdom

import { createHash } from 'node:crypto';

import { afterEach, describe, expect, test, vi } from 'vitest';

import {
    ASIDE_HIDDEN_HINT_INIT_SCRIPT,
    ASIDE_HIDDEN_HINT_INIT_SCRIPT_CSP_HASH,
    ASIDE_HIDDEN_HINT_MEDIA_QUERY,
} from '#/helpers/asideHiddenHint.js';

function stubMatchMedia(matches: boolean) {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches }));
}

function runInitScript() {
    // Execute the exact string the layout embeds.
    new Function(ASIDE_HIDDEN_HINT_INIT_SCRIPT)();
}

describe('aside-hidden hint init script', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        delete document.documentElement.dataset.asideHidden;
    });

    test('marks the document inside the band', () => {
        stubMatchMedia(true);
        runInitScript();
        expect(document.documentElement.dataset.asideHidden).toBe('');
    });

    test('leaves the document unmarked outside the band', () => {
        stubMatchMedia(false);
        runInitScript();
        expect(document.documentElement.dataset.asideHidden).toBeUndefined();
    });

    test('asks the media query the app shell folds on', () => {
        stubMatchMedia(false);
        runInitScript();
        expect(matchMedia).toHaveBeenCalledWith(ASIDE_HIDDEN_HINT_MEDIA_QUERY);
    });

    test('survives a viewport it cannot read', () => {
        vi.stubGlobal('matchMedia', () => {
            throw new DOMException('matchMedia is unavailable.', 'NotSupportedError');
        });
        expect(() => runInitScript()).not.toThrow();
    });

    test('matches the CSP hash the proxy serves', () => {
        const digest = createHash('sha256').update(ASIDE_HIDDEN_HINT_INIT_SCRIPT).digest('base64');
        expect(ASIDE_HIDDEN_HINT_INIT_SCRIPT_CSP_HASH).toBe(`'sha256-${digest}'`);
    });
});
