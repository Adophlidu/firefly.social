import { getExceptionTrackerConfig } from '#/config.js';

export interface TraceContext {
    traceId?: string;
    spanId?: string;
}

/** OTel uses an all-zero traceId to mean "no active span". */
function isInvalidTraceId(traceId: string | undefined): boolean {
    return !traceId || /^0+$/.test(traceId);
}

/**
 * Sync resolver — reads ONLY the consumer-supplied `getTraceContext` callback.
 * Used by both `reportException` (sendBeacon during page unload cannot await)
 * and `reportExceptionServer`. Returns `{}` when no callback is configured or
 * no span is active.
 *
 * (A previous async zero-config fallback lazily imported `@opentelemetry/api`
 * here. It was removed: its dynamic import could not be made both
 * Turbopack-16.3-clean and Edge-runtime-safe, and the `getTraceContext`
 * callback — which apps/web sets — already covers trace correlation without it.
 * `@opentelemetry/api` remains an optional peer for consumers that wire it up
 * via the callback.)
 */
export function resolveTraceContextSync(): TraceContext {
    const cb = getExceptionTrackerConfig()?.getTraceContext;
    if (typeof cb !== 'function') return {};

    try {
        const ctx = cb();
        if (!ctx) return {};
        if (isInvalidTraceId(ctx.traceId)) return {};
        return { traceId: ctx.traceId, spanId: ctx.spanId };
    } catch {
        return {};
    }
}
