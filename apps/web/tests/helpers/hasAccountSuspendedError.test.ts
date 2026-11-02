import { Source } from '@dimensiondev/enums';
import { NotFoundError } from '@dimensiondev/utils/error';
import { describe, expect, it } from 'vitest';

import { AccountSuspendedError } from '#/constants/error.js';
import { hasAccountSuspendedError } from '#/helpers/hasAccountSuspendedError.js';

describe('hasAccountSuspendedError', () => {
    it('matches a direct AccountSuspendedError', () => {
        expect(hasAccountSuspendedError(new AccountSuspendedError('alice', Source.Twitter))).toBe(true);
    });

    it('matches an AccountSuspendedError nested in an AggregateError', () => {
        const error = new AggregateError(
            [new AccountSuspendedError('alice', Source.Twitter), new Error('Unauthorized')],
            'At least one of the attempts fails',
        );
        expect(hasAccountSuspendedError(error)).toBe(true);
    });

    it('matches by name when the class was lost', () => {
        const error = new Error('Account suspended with handle=alice, source=Twitter.');
        error.name = 'AccountSuspendedError';
        expect(hasAccountSuspendedError(new AggregateError([error, new Error('Unauthorized')], 'all failed'))).toBe(
            true,
        );
    });

    it('does not match other errors', () => {
        expect(hasAccountSuspendedError(new NotFoundError('missing'))).toBe(false);
        expect(hasAccountSuspendedError(new AggregateError([new NotFoundError('missing')], 'all failed'))).toBe(false);
        expect(hasAccountSuspendedError(undefined)).toBe(false);
    });
});
