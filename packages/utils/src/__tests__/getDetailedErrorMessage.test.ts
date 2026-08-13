import { describe, expect, test } from 'vitest';

import { getDetailedErrorMessage } from '../getDetailedErrorMessage';

describe('getDetailedErrorMessage', () => {
    test('returns the stringified value for non-Error input', () => {
        expect(getDetailedErrorMessage('boom')).toBe('boom');
        expect(getDetailedErrorMessage(404)).toBe('404');
        expect(getDetailedErrorMessage(null)).toBe('null');
    });

    test('returns the friendly message for a network TypeError', () => {
        expect(getDetailedErrorMessage(new TypeError('Failed to fetch'))).toBe(
            'Network error — the request could not reach the server. Check your connection and try again.',
        );
    });

    test('returns the friendly message for an abort error', () => {
        const abort = Object.assign(new Error('The user aborted a request'), { name: 'AbortError' });
        expect(getDetailedErrorMessage(abort)).toBe(
            'Network error — the request could not reach the server. Check your connection and try again.',
        );
    });

    test('returns the trimmed stack for a normal Error with a stack', () => {
        const error = new Error('something broke');
        expect(getDetailedErrorMessage(error)).toBe(error.stack?.trim());
    });

    test('falls back to the message when the Error has no stack', () => {
        const error = new Error('no stack here');
        delete error.stack;
        expect(getDetailedErrorMessage(error)).toBe('no stack here');
    });
});
