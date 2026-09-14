import { describe, expect, test } from 'vitest';

import { AbortError, NetworkError } from '../error';
import { getDetailedErrorMessage } from '../getDetailedErrorMessage';

describe('getDetailedErrorMessage', () => {
    test('returns the stringified value for non-Error input', () => {
        expect(getDetailedErrorMessage('boom')).toBe('boom');
        expect(getDetailedErrorMessage(404)).toBe('404');
        expect(getDetailedErrorMessage(null)).toBe('null');
    });

    test('returns the friendly message with the raw error appended for a network TypeError', () => {
        expect(getDetailedErrorMessage(new TypeError('Failed to fetch'))).toBe(
            [
                'Network error — the request could not reach the server. Check your connection and try again.',
                '(TypeError: Failed to fetch)',
            ].join('\n'),
        );
    });

    test('returns the friendly message with the raw error appended for a typed NetworkError', () => {
        expect(getDetailedErrorMessage(new NetworkError('Failed to fetch https://example.com/api: TypeError'))).toBe(
            [
                'Network error — the request could not reach the server. Check your connection and try again.',
                '(NetworkError: Failed to fetch https://example.com/api: TypeError)',
            ].join('\n'),
        );
    });

    test('does not label a typed abort error as a network error', () => {
        const abort = new AbortError('The user aborted a request');
        expect(getDetailedErrorMessage(abort)).not.toContain('Network error');
        expect(getDetailedErrorMessage(abort)).toContain('The user aborted a request');
    });

    test('does not label a DOMException abort as a network error', () => {
        const abort = new DOMException('The user aborted a request', 'AbortError');
        expect(getDetailedErrorMessage(abort)).not.toContain('Network error');
        expect(getDetailedErrorMessage(abort)).toContain('The user aborted a request');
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
