import { describe, expect, it } from 'vitest';

import { isSearchShortcut } from '#/helpers/isSearchShortcut.js';

describe('isSearchShortcut', () => {
    it('accepts a plain slash outside editable fields', () => {
        expect(isSearchShortcut({ key: '/' }, null)).toBe(true);
        expect(isSearchShortcut({ key: '/' }, { tagName: 'DIV' })).toBe(true);
    });

    it('leaves a slash typed into a field alone', () => {
        expect(isSearchShortcut({ key: '/' }, { tagName: 'INPUT' })).toBe(false);
        expect(isSearchShortcut({ key: '/' }, { tagName: 'textarea' })).toBe(false);
        expect(isSearchShortcut({ key: '/' }, { tagName: 'DIV', isContentEditable: true })).toBe(false);
        expect(isSearchShortcut({ key: '/' }, { tagName: 'SPAN', closest: () => ({}) })).toBe(false);
    });

    it('accepts ⌘K or Ctrl+K even from a field', () => {
        expect(isSearchShortcut({ key: 'k', metaKey: true }, { tagName: 'INPUT' })).toBe(true);
        expect(isSearchShortcut({ key: 'K', ctrlKey: true }, null)).toBe(true);
    });

    it('rejects other chords, repeats and IME composition', () => {
        expect(isSearchShortcut({ key: 'k' }, null)).toBe(false);
        expect(isSearchShortcut({ key: 'k', metaKey: true, ctrlKey: true }, null)).toBe(false);
        expect(isSearchShortcut({ key: 'k', metaKey: true, shiftKey: true }, null)).toBe(false);
        expect(isSearchShortcut({ key: 'k', metaKey: true, altKey: true }, null)).toBe(false);
        expect(isSearchShortcut({ key: '/', ctrlKey: true }, null)).toBe(false);
        expect(isSearchShortcut({ key: '/', repeat: true }, null)).toBe(false);
        expect(isSearchShortcut({ key: '/', isComposing: true }, null)).toBe(false);
    });
});
