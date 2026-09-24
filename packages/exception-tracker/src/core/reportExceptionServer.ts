import { getExceptionTrackerConfig, isExceptionTrackerEnabled } from '#/config.js';
import { getBreadcrumbsForReport } from '#/core/breadcrumbs.js';
import { resolveTraceContextSync } from '#/core/traceContext.js';
import { normalizeError } from '#/helpers/normalizeError.js';
import { sanitizeText, scrubUrl } from '#/helpers/scrub.js';
import type { ExceptionServerPayload } from '#/types.js';

/**
 * Reports an exception from the server (e.g. API route) to the firefly-exception-tracker.
 * Message and stack_trace are derived from error; payload supplies the rest.
 * No-op if server config is not configured.
 *
 * Must call configureExceptionTracker() with server config before using.
 */
export async function reportExceptionServer(
    error: unknown,
    payload: Partial<ExceptionServerPayload> = {},
): Promise<void> {
    if (!isExceptionTrackerEnabled()) {
        return;
    }

    const cfg = getExceptionTrackerConfig()?.getServer?.();
    if (!cfg?.baseUrl) {
        console.warn('[reportExceptionServer] Server config or baseUrl is not configured');
        return;
    }

    try {
        const err = normalizeError(error);
        const base = cfg.baseUrl.replace(/\/$/, '');
        const url = `${base}/api/exceptions`;

        // Trace correlation (sync callback — getTraceContext in config).
        const trace = resolveTraceContextSync();
        const traceId = payload.trace_id ?? trace.traceId;
        const spanId = payload.span_id ?? trace.spanId;
        const breadcrumbs = payload.breadcrumbs ?? getBreadcrumbsForReport();

        await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...payload,

                // exception type
                exception_type: 'api_route_error',

                // message and stack trace (redacted: URLs in fetch errors, long hex values)
                message: sanitizeText(err.message),
                stack_trace: sanitizeText(err.stack),

                // urls (query string stripped)
                ...(payload.request_url ? { request_url: scrubUrl(payload.request_url) } : {}),
                severity: 'error',

                // service name
                service_name: cfg.serviceName ?? 'firefly-server',

                // version
                release_version: cfg.version ?? '',
                commit_hash: cfg.commitHash ?? '',

                // environment
                vercel_environment: cfg.vercelEnvironment,
                environment: cfg.environment,

                // OTel trace correlation
                ...(traceId ? { trace_id: traceId } : {}),
                ...(spanId ? { span_id: spanId } : {}),

                // breadcrumbs trail
                ...(breadcrumbs.length ? { breadcrumbs } : {}),
            }),
        });
    } catch {
        // Best-effort; avoid throwing and affecting the API response
    }
}
