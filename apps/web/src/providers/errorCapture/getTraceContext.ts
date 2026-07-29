import { trace } from '@opentelemetry/api';

/**
 * Returns the active OTel span's `{ traceId, spanId }` so an exception report can
 * be correlated with its upstream fetch/render spans.
 *
 * Sync on purpose: `reportException` sends via `sendBeacon` during page unload,
 * which cannot await. The SDK's async lazy-import fallback doesn't apply here.
 *
 * Returns `undefined` when no span is active (OTel off, or outside a request) so
 * the report simply omits the trace fields.
 */
export function getTraceContext(): { traceId?: string; spanId?: string } | undefined {
    try {
        const span = trace.getActiveSpan();
        const ctx = span?.spanContext();
        if (!ctx?.traceId) return undefined;
        // OTel uses an all-zero traceId to mean "no active span".
        if (/^0+$/.test(ctx.traceId)) return undefined;
        return { traceId: ctx.traceId, spanId: ctx.spanId };
    } catch {
        return undefined;
    }
}
