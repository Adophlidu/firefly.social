import { getExceptionTrackerConfig } from '@/config.js';

export interface TraceContext {
    traceId?: string;
    spanId?: string;
}

/** OTel uses an all-zero traceId to mean "no active span". */
function isInvalidTraceId(traceId: string | undefined): boolean {
    return !traceId || /^0+$/.test(traceId);
}

// Minimal shape of @opentelemetry/api we touch — keeps the SDK free of a hard
// dependency while still being typed here.
interface OtelSpanContext {
    traceId: string;
    spanId: string;
}
interface OtelSpan {
    spanContext(): OtelSpanContext;
}
interface OtelTrace {
    getActiveSpan?(): OtelSpan | undefined;
}
interface OtelApi {
    trace?: OtelTrace;
}

/**
 * Sync resolver — reads ONLY the consumer-supplied `getTraceContext` callback.
 * Used by `reportException` because sendBeacon during page unload cannot await.
 * Returns `{}` when no callback is configured or no span is active.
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

/**
 * Async resolver — callback first, then a best-effort lazy load of
 * `@opentelemetry/api` as a zero-config fallback (consumers that ship OTel but
 * supply no callback). Never throws. Used by `reportExceptionServer` (async).
 *
 * The specifier is built from parts so bundlers (rolldown/webpack/vite) cannot
 * constant-fold it into a static `import("@opentelemetry/api")` — which would
 * force the package to be resolvable at build/test time. This keeps
 * `@opentelemetry/api` a purely optional peer dependency, resolved at runtime
 * in the consumer; where it is absent the import simply rejects (caught below).
 */
export async function resolveTraceContext(): Promise<TraceContext> {
    const fromCb = resolveTraceContextSync();
    if (fromCb.traceId) return fromCb;
    try {
        // Array-join specifier: bundlers (rolldown/webpack/vite) cannot constant-fold
        // this into a static `import("@opentelemetry/api")`, so they treat it as a
        // fully-dynamic runtime import and do NOT try to resolve the package at build
        // time. Keeps @opentelemetry/api a purely optional peer dependency.
        const specifier = ['@opentelemetry', 'api'].join('/');
        const api = (await import(specifier)) as OtelApi | undefined;
        const ctx = api?.trace?.getActiveSpan?.()?.spanContext?.();
        if (!isInvalidTraceId(ctx?.traceId)) {
            return { traceId: ctx!.traceId, spanId: ctx!.spanId };
        }
    } catch {
        // @opentelemetry/api not installed — zero-config fallback is a no-op.
    }
    return {};
}
