import { describe, expect, it } from 'vitest';

import { createClickStreak, createKeySequence, createRateLimiter, isEasterEggKey } from '#/helpers/festiveEasterEgg.js';

const plain = { altKey: false, ctrlKey: false, metaKey: false };

describe('createClickStreak', () => {
    it('fires on the fifth click within the window and then starts over', () => {
        const click = createClickStreak(5, 2000);
        expect([0, 300, 600, 900].map(click)).toEqual([false, false, false, false]);
        expect(click(1200)).toBe(true);
        expect(click(1300)).toBe(false);
    });

    it('forgets clicks older than the window', () => {
        const click = createClickStreak(5, 2000);
        [0, 100, 200, 300].forEach(click);
        expect(click(2500)).toBe(false);
    });
});

describe('createKeySequence', () => {
    it('matches "snow" typed in a row, case-insensitively', () => {
        const type = createKeySequence('snow');
        expect(['x', 'S', 'n', 'o'].map((key, index) => type(key, index * 100))).toEqual([false, false, false, false]);
        expect(type('W', 400)).toBe(true);
    });

    it('starts over after a long pause or a non-character key', () => {
        const type = createKeySequence('snow', 1500);
        type('s', 0);
        type('n', 100);
        type('o', 2000);
        expect(type('w', 2100)).toBe(false);

        const typeAgain = createKeySequence('snow');
        ['s', 'n', 'o'].forEach((key, index) => typeAgain(key, index));
        typeAgain('Shift', 5);
        expect(typeAgain('w', 6)).toBe(false);
    });
});

describe('isEasterEggKey', () => {
    it('ignores modified keys and editable targets', () => {
        expect(isEasterEggKey({ key: 's', ...plain }, null)).toBe(true);
        expect(isEasterEggKey({ key: 's', ...plain, metaKey: true }, null)).toBe(false);
        expect(isEasterEggKey({ key: 's', ...plain, repeat: true }, null)).toBe(false);
        expect(isEasterEggKey({ key: 's', ...plain }, { tagName: 'input' })).toBe(false);
        expect(isEasterEggKey({ key: 's', ...plain }, { tagName: 'TEXTAREA' })).toBe(false);
        expect(isEasterEggKey({ key: 's', ...plain }, { tagName: 'DIV', isContentEditable: true })).toBe(false);
        expect(isEasterEggKey({ key: 's', ...plain }, { tagName: 'SPAN', closest: () => ({}) })).toBe(false);
        expect(isEasterEggKey({ key: 's', ...plain }, { tagName: 'BUTTON', closest: () => null })).toBe(true);
    });
});

describe('createRateLimiter', () => {
    it('lets one call through per interval', () => {
        const allow = createRateLimiter(120);
        expect(allow(1000)).toBe(true);
        expect(allow(1050)).toBe(false);
        expect(allow(1119)).toBe(false);
        expect(allow(1120)).toBe(true);
    });
});
