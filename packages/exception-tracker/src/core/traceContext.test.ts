import { afterEach, describe, expect, it } from 'vitest';

import { configureExceptionTracker } from '@/config.js';
import { resolveTraceContext, resolveTraceContextSync } from '@/core/traceContext.js';

afterEach(() => {
    // Reset config so tests don't leak into each other.
    configureExceptionTracker({ enabled: false });
});

describe('resolveTraceContextSync (callback path)', () => {
    it('returns the callback trace context', () => {
        configureExceptionTracker({
            enabled: true,
            getTraceContext: () => ({ traceId: 'abcdef0123456789abcdef0123456789', spanId: '1234567890abcdef' }),
        });
        expect(resolveTraceContextSync()).toEqual({
            traceId: 'abcdef0123456789abcdef0123456789',
            spanId: '1234567890abcdef',
        });
    });

    it('filters OTel all-zero sentinel traceId', () => {
        configureExceptionTracker({
            enabled: true,
            getTraceContext: () => ({ traceId: '0'.repeat(32), spanId: '0'.repeat(16) }),
        });
        expect(resolveTraceContextSync()).toEqual({});
    });

    it('returns {} when no callback is configured', () => {
        configureExceptionTracker({ enabled: true });
        expect(resolveTraceContextSync()).toEqual({});
    });

    it('returns {} when the callback throws', () => {
        configureExceptionTracker({
            enabled: true,
            getTraceContext: () => {
                throw new Error('boom');
            },
        });
        expect(resolveTraceContextSync()).toEqual({});
    });

    it('returns {} when the callback returns undefined', () => {
        configureExceptionTracker({ enabled: true, getTraceContext: () => undefined });
        expect(resolveTraceContextSync()).toEqual({});
    });
});

describe('resolveTraceContext (async fallback)', () => {
    it('uses the callback when present', async () => {
        configureExceptionTracker({
            enabled: true,
            getTraceContext: () => ({ traceId: '1234567890abcdef1234567890abcdef' }),
        });
        expect(await resolveTraceContext()).toEqual({ traceId: '1234567890abcdef1234567890abcdef' });
    });

    it('resolves to {} with no callback and no @opentelemetry/api available', async () => {
        configureExceptionTracker({ enabled: true });
        expect(await resolveTraceContext()).toEqual({});
    });
});
