import { describe, expect, it } from 'vitest';

import { resolveActivityRowExpanded } from '#/activityRowExpanded.js';

describe('resolveActivityRowExpanded', () => {
    it('opens a live think row and closes it when reasoning settles', () => {
        expect(resolveActivityRowExpanded(null, undefined, 'think', true)).toBe(true);
        expect(resolveActivityRowExpanded(null, undefined, 'think', false)).toBe(false);
    });

    it('keeps a think row open after settle when the user re-opened it', () => {
        expect(resolveActivityRowExpanded(true, undefined, 'think', false)).toBe(true);
    });

    it('keeps a think row closed when the user collapsed it while it was live', () => {
        expect(resolveActivityRowExpanded(false, undefined, 'think', true)).toBe(false);
    });

    it('opens a live Worked row and closes it when the run settles', () => {
        expect(resolveActivityRowExpanded(null, undefined, 'worked', true)).toBe(true);
        expect(resolveActivityRowExpanded(null, undefined, 'worked', false)).toBe(false);
    });

    it('keeps a settled Worked row open when the user re-opened it', () => {
        expect(resolveActivityRowExpanded(true, undefined, 'worked', false)).toBe(true);
    });

    it('honors defaultExpanded on a settled Worked row', () => {
        expect(resolveActivityRowExpanded(null, true, 'worked', false)).toBe(true);
    });
});
