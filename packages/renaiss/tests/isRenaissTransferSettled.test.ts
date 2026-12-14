import { describe, expect, test } from 'vitest';

import { isRenaissTransferSettled } from '#/isRenaissTransferSettled.js';

describe('isRenaissTransferSettled', () => {
    test('success and fail are final', () => {
        expect(isRenaissTransferSettled('success')).toBe(true);
        expect(isRenaissTransferSettled('fail')).toBe(true);
    });

    test('pending, unknown and missing statuses are not', () => {
        expect(isRenaissTransferSettled('pending')).toBe(false);
        expect(isRenaissTransferSettled('processing')).toBe(false);
        expect(isRenaissTransferSettled(null)).toBe(false);
        expect(isRenaissTransferSettled(undefined)).toBe(false);
    });
});
