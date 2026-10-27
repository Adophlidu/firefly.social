import { describe, expect, it } from 'vitest';

import { TweetUnavailableError } from '#/constants/error.js';
import { hasTweetUnavailableError } from '#/helpers/hasTweetUnavailableError.js';

describe('hasTweetUnavailableError', () => {
    it('matches a direct TweetUnavailableError', () => {
        expect(hasTweetUnavailableError(new TweetUnavailableError(TweetUnavailableError.message))).toBe(true);
    });

    it('matches a TweetUnavailableError nested in an AggregateError', () => {
        const error = new AggregateError(
            [new TweetUnavailableError(TweetUnavailableError.message), new Error('Unauthorized')],
            'At least one of the attempts fails',
        );
        expect(hasTweetUnavailableError(error)).toBe(true);
    });

    it('matches by name when the class was lost', () => {
        const error = new Error(TweetUnavailableError.message);
        error.name = 'TweetUnavailableError';
        expect(hasTweetUnavailableError(new AggregateError([error], 'all failed'))).toBe(true);
    });

    it('does not match other errors', () => {
        expect(hasTweetUnavailableError(new Error('Not implemented.'))).toBe(false);
        expect(hasTweetUnavailableError(new AggregateError([new Error('No session found.')], 'all failed'))).toBe(
            false,
        );
        expect(hasTweetUnavailableError(undefined)).toBe(false);
    });
});
