import { describe, expect, test } from 'vitest';

import { removeAtEnd } from '../removeAtEnd';

describe('removeAtEnd', () => {
    test('removes a trailing url fragment along with its protocol', () => {
        expect(removeAtEnd('Check this out https://example.com/page', 'https://example.com/page')).toBe(
            'Check this out',
        );
    });

    test('removes a trailing bare fragment with no protocol', () => {
        expect(removeAtEnd('See example.com/page', 'example.com/page')).toBe('See');
    });

    test('matches regardless of the protocol used in the fragment', () => {
        expect(removeAtEnd('Check https://example.com/page', 'http://example.com/page')).toBe('Check');
    });

    test('removes the whole content when it is entirely the fragment', () => {
        expect(removeAtEnd('https://example.com/page', 'https://example.com/page')).toBe('');
    });

    test('leaves content untouched when the fragment is not at the end', () => {
        expect(removeAtEnd('example.com/page is my link', 'example.com/page')).toBe('example.com/page is my link');
    });

    test('trims trailing whitespace even without a match', () => {
        expect(removeAtEnd('Hello world   ', 'https://foo.com')).toBe('Hello world');
    });
});
