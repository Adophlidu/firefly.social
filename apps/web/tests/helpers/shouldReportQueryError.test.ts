import { describe, expect, it, vi } from 'vitest';

import { shouldReportQueryError } from '#/helpers/shouldReportQueryError.js';

describe('shouldReportQueryError', () => {
    it('ignores handled error types', () => {
        expect(shouldReportQueryError(Object.assign(new Error('expired'), { name: 'SessionExpiredError' }))).toBe(
            false,
        );
    });

    it('ignores cancelled operations', () => {
        expect(shouldReportQueryError(new Error('The operation was aborted'))).toBe(false);
    });

    it('ignores fetch failures while offline', () => {
        vi.stubGlobal('navigator', { onLine: false });
        try {
            expect(shouldReportQueryError(new TypeError('Failed to fetch'))).toBe(false);
            expect(shouldReportQueryError(new TypeError('Load failed'))).toBe(false);
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('reports fetch failures while online (possible real outage)', () => {
        vi.stubGlobal('navigator', { onLine: true });
        try {
            expect(shouldReportQueryError(new TypeError('Failed to fetch'))).toBe(true);
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('reports unknown errors and non-error values', () => {
        expect(shouldReportQueryError(new Error('boom'))).toBe(true);
        expect(shouldReportQueryError('a string')).toBe(true);
    });
});
