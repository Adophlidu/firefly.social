import { FireflyApiError } from '@dimensiondev/utils/error';
import { describe, expect, test } from 'vitest';

import { FetchError } from '#/constants/error.js';
import { getFireflyErrorCode } from '#/helpers/getFireflyErrorCode.js';

describe('getFireflyErrorCode', () => {
    test('reads the code of an error envelope', () => {
        expect(getFireflyErrorCode(new FireflyApiError('refused', 2730))).toBe(2730);
    });

    test('reads the code from the body of an HTTP error', () => {
        const error = new FetchError('400', 'u', 400, 'Bad Request', '{"code":2730,"error":["not allowed"]}');
        expect(getFireflyErrorCode(error)).toBe(2730);
    });

    test('is undefined when there is no code', () => {
        expect(getFireflyErrorCode(new FetchError('404', 'u', 404, 'Not Found', '<html>'))).toBeUndefined();
        expect(getFireflyErrorCode(new Error('network down'))).toBeUndefined();
    });
});
