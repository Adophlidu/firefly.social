import { beforeEach, describe, expect, it } from 'vitest';

import {
    addBreadcrumb,
    clearBreadcrumbs,
    configureBreadcrumbs,
    getBreadcrumbs,
    getBreadcrumbsForReport,
} from '@/core/breadcrumbs.js';

beforeEach(() => {
    clearBreadcrumbs();
    configureBreadcrumbs({ enabled: true, max: 50 });
});

describe('breadcrumb ring buffer', () => {
    it('records breadcrumbs newest-last', () => {
        addBreadcrumb({ type: 'fetch', message: 'a' });
        addBreadcrumb({ type: 'fetch', message: 'b' });
        const crumbs = getBreadcrumbs();
        expect(crumbs).toHaveLength(2);
        expect(crumbs[0].message).toBe('a');
        expect(crumbs[1].message).toBe('b');
    });

    it('stamps an ISO timestamp when omitted', () => {
        addBreadcrumb({ type: 'manual' });
        const crumb = getBreadcrumbs()[0];
        expect(crumb.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('does not drain the buffer on read (copy semantics)', () => {
        addBreadcrumb({ type: 'manual' });
        getBreadcrumbs();
        expect(getBreadcrumbs()).toHaveLength(1);
    });

    it('drops the oldest entry once the cap is exceeded (FIFO)', () => {
        configureBreadcrumbs({ max: 2 });
        addBreadcrumb({ type: 'fetch', message: 'a' });
        addBreadcrumb({ type: 'fetch', message: 'b' });
        addBreadcrumb({ type: 'fetch', message: 'c' });
        const crumbs = getBreadcrumbs();
        expect(crumbs.map((c) => c.message)).toEqual(['b', 'c']);
    });

    it('trims to a smaller cap when reconfigured', () => {
        addBreadcrumb({ type: 'fetch', message: 'a' });
        addBreadcrumb({ type: 'fetch', message: 'b' });
        addBreadcrumb({ type: 'fetch', message: 'c' });
        configureBreadcrumbs({ max: 1 });
        expect(getBreadcrumbs().map((c) => c.message)).toEqual(['c']);
    });

    it('is a no-op when disabled', () => {
        configureBreadcrumbs({ enabled: false });
        addBreadcrumb({ type: 'manual' });
        expect(getBreadcrumbs()).toHaveLength(0);
    });

    it('truncates over-long data values and redacts sensitive keys', () => {
        addBreadcrumb({
            type: 'manual',
            data: { long: 'x'.repeat(600), token: 'secret', ok: 'fine' },
        });
        const crumb = getBreadcrumbs()[0];
        expect((crumb.data as Record<string, string>).long.length).toBe(501);
        expect((crumb.data as Record<string, string>).token).toBe('[REDACTED]');
        expect((crumb.data as Record<string, string>).ok).toBe('fine');
    });

    it('getBreadcrumbsForReport trims oldest first under a byte budget', () => {
        // 5 large breadcrumbs, each >100 bytes; budget allows ~2.
        for (let i = 0; i < 5; i += 1) {
            addBreadcrumb({ type: 'manual', message: 'x'.repeat(100) });
        }

        const trimmed = getBreadcrumbsForReport(250);
        expect(trimmed.length).toBeLessThan(5);
        // Newest entries are retained (FIFO drop from the front).
        const all = getBreadcrumbs();
        expect(trimmed[trimmed.length - 1]).toEqual(all[all.length - 1]);
    });

    it('returns the full trail when under the budget', () => {
        addBreadcrumb({ type: 'manual', message: 'tiny' });
        expect(getBreadcrumbsForReport(32_000)).toHaveLength(1);
    });
});
