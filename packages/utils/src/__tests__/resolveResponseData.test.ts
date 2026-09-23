import { describe, expect, it } from 'vitest';

import { resolveResponseData } from '../resolveResponseData';

describe('resolveResponseData', () => {
    it('returns data on success', () => {
        expect(resolveResponseData({ success: true, data: [1, 2] })).toEqual([1, 2]);
    });

    it('throws the explicit message before the server message', () => {
        const failure = { success: false as const, error: { code: 40001, message: 'server says no' } };
        expect(() => resolveResponseData(failure, 'custom')).toThrow('custom');
        expect(() => resolveResponseData(failure)).toThrow('server says no');
    });

    it('falls back to a generic message', () => {
        expect(() => resolveResponseData({ success: false, error: { code: 40001, message: '' } })).toThrow(
            'Failed to resolve response data.',
        );
    });
});
