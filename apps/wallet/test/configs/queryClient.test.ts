import { describe, expect, it, vi } from 'vitest';

import { shouldReportError, SILENT_PREFETCH_META } from '#/configs/queryClient.js';

vi.mock('@dimensiondev/exception-tracker', () => ({ captureException: vi.fn(), ExceptionId: {} }));

function query(meta: Record<string, unknown> | undefined, observers: number) {
    return { meta, getObserversCount: () => observers };
}

describe('shouldReportError', () => {
    const error = new Error('Hyperliquid unavailable');

    it('skips a failed background prefetch nothing on screen uses', () => {
        expect(shouldReportError(error, query(SILENT_PREFETCH_META, 0))).toBe(false);
    });

    it('reports it once a page observes the same query', () => {
        expect(shouldReportError(error, query(SILENT_PREFETCH_META, 1))).toBe(true);
    });

    it('reports ordinary query failures', () => {
        expect(shouldReportError(error, query(undefined, 0))).toBe(true);
        expect(shouldReportError(error)).toBe(true);
    });

    it('still skips aborts', () => {
        expect(shouldReportError(new DOMException('aborted', 'AbortError'), query(undefined, 1))).toBe(false);
    });
});
