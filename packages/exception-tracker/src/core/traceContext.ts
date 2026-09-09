import { getExceptionTrackerConfig } from '#/config.js';

export interface TraceContext {
    traceId?: string;
    spanId?: string;
}

/** An all-zero traceId conventionally means "no active span". */
function isInvalidTraceId(traceId: string | undefined): boolean {
    return !traceId || /^0+$/.test(traceId);
}

/**
 * Sync resolver — reads ONLY the consumer-supplied `getTraceContext` callback.
 * Used by both `reportException` (sendBeacon during page unload cannot await)
 * and `reportExceptionServer`. Returns `{}` when no callback is configured or
 * no span is active.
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
