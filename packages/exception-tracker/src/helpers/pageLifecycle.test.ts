import { describe, expect, it } from 'vitest';

import { decideTearingDown } from '#/helpers/pageLifecycle.js';

describe('decideTearingDown', () => {
    describe('teardown signal', () => {
        it('latches on regardless of visibility state', () => {
            expect(decideTearingDown('teardown', 'visible')).toBe(true);
            expect(decideTearingDown('teardown', 'hidden')).toBe(true);
            expect(decideTearingDown('teardown', undefined)).toBe(true);
        });
    });

    describe('visibility signal', () => {
        it('latches on when the page is hidden (backgrounded)', () => {
            expect(decideTearingDown('visibility', 'hidden')).toBe(true);
        });

        it('resets off when the page becomes visible again', () => {
            // The reset is what keeps idle-crash recovery alive after a
            // background/teardown latch (bfcache-safe).
            expect(decideTearingDown('visibility', 'visible')).toBe(false);
        });

        it('treats a missing visibility state as not-hidden (no false latch)', () => {
            expect(decideTearingDown('visibility', undefined)).toBe(false);
        });
    });

    describe('restore signal', () => {
        it('resets off on bfcache restore / fresh show', () => {
            expect(decideTearingDown('restore', 'visible')).toBe(false);
            expect(decideTearingDown('restore', 'hidden')).toBe(false);
            expect(decideTearingDown('restore', undefined)).toBe(false);
        });
    });

    describe('lifecycle sequence (bfcache-safe reset)', () => {
        it('background → return → still recovers (tearingDown ends false)', () => {
            // User backgrounds the tab.
            let state = decideTearingDown('visibility', 'hidden');
            expect(state).toBe(true);
            // User returns — a later idle crash should still reload.
            state = decideTearingDown('visibility', 'visible');
            expect(state).toBe(false);
        });

        it('navigate away → bfcache restore → recovers again', () => {
            let state = decideTearingDown('teardown');
            expect(state).toBe(true);
            // Back/forward bfcache restore.
            state = decideTearingDown('restore');
            expect(state).toBe(false);
        });

        it('idle crash on a live page never latches', () => {
            const state = decideTearingDown('visibility', 'visible');
            expect(state).toBe(false);
        });
    });
});
