import { NotFoundError } from '@dimensiondev/utils/error';
import { describe, expect, it } from 'vitest';

import { FetchError } from '#/constants/error.js';
import { hasNotFoundError } from '#/helpers/hasNotFoundError.js';

describe('hasNotFoundError', () => {
    it('matches a direct NotFoundError', () => {
        expect(hasNotFoundError(new NotFoundError('The tweet not found with id: 1'))).toBe(true);
    });

    it('matches a NotFoundError nested in an AggregateError', () => {
        const error = new AggregateError(
            [new NotFoundError('The tweet not found with id: 1'), new Error('Not implemented.')],
            'At least one of the attempts fails',
        );
        expect(hasNotFoundError(error)).toBe(true);
    });

    it('matches a deeply nested NotFoundError', () => {
        const error = new AggregateError(
            [new AggregateError([new NotFoundError()], 'outer'), new Error('No session found.')],
            'At least one of the attempts fails',
        );
        expect(hasNotFoundError(error)).toBe(true);
    });

    it('matches by name when the class was lost', () => {
        const error = new Error('The twitter profile not found with handle: foo');
        error.name = 'NotFoundError';
        expect(hasNotFoundError(new AggregateError([error, new Error('Unauthorized')], 'all failed'))).toBe(true);
    });

    it('matches a Firefly hub HTTP 404', () => {
        expect(
            hasNotFoundError(new FetchError('missing', 'https://api.firefly.land/profile', 404, 'Not Found', '')),
        ).toBe(true);
        expect(
            hasNotFoundError(new FetchError('oops', 'https://api.firefly.land/profile', 502, 'Bad Gateway', '')),
        ).toBe(false);
    });

    it('does not match other errors', () => {
        expect(hasNotFoundError(new Error('Not implemented.'))).toBe(false);
        expect(hasNotFoundError(new AggregateError([new Error('No session found.')], 'all failed'))).toBe(false);
        expect(hasNotFoundError(undefined)).toBe(false);
    });
});
