import { describe, expect, it } from 'vitest';

import { stepComposerHistory } from '#/composerHistory.js';

const history = ['newest', 'middle', 'oldest'];

describe('stepComposerHistory', () => {
    it('starts browsing with ↑ from an empty composer', () => {
        expect(stepComposerHistory(history, null, '', 'up')).toEqual({ index: 0, value: 'newest' });
    });

    it('leaves the arrows alone when there is text, no history, or ↓ outside browsing', () => {
        expect(stepComposerHistory(history, null, 'draft', 'up')).toBeNull();
        expect(stepComposerHistory([], null, '', 'up')).toBeNull();
        expect(stepComposerHistory(history, null, '', 'down')).toBeNull();
    });

    it('walks back with ↑ and stays on the oldest entry', () => {
        expect(stepComposerHistory(history, 0, 'newest', 'up')).toEqual({ index: 1, value: 'middle' });
        expect(stepComposerHistory(history, 2, 'oldest', 'up')).toEqual({ index: 2, value: 'oldest' });
    });

    it('walks forward with ↓ and clears past the newest entry', () => {
        expect(stepComposerHistory(history, 2, 'oldest', 'down')).toEqual({ index: 1, value: 'middle' });
        expect(stepComposerHistory(history, 0, 'newest', 'down')).toEqual({ index: null, value: '' });
    });

    it('stops browsing once the recalled text is edited', () => {
        expect(stepComposerHistory(history, 1, 'middle edited', 'up')).toBeNull();
        expect(stepComposerHistory(history, 1, 'middle edited', 'down')).toBeNull();
    });
});
