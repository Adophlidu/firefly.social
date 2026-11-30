import { getExceptionTrackerConfig } from '#/config.js';
import { installAutoBreadcrumbHooks } from '#/core/autoBreadcrumbs.js';
import { captureException, ExceptionId } from '#/core/captureException.js';
import { classifyError, extractChunkAsset } from '#/helpers/classifyError.js';
import { getErrorMessage } from '#/helpers/getErrorMessage.js';
import { isInjectedScriptError } from '#/helpers/isInjectedScriptError.js';
import { installPageLifecycleListeners, isPageTearingDown } from '#/helpers/pageLifecycle.js';
import { hasReloadedForChunkError, reloadOnceForChunkError } from '#/helpers/reloadOnChunkError.js';
import { isFloatingBridgeTimeout, shouldIgnoreError } from '#/helpers/shouldIgnoreError.js';
import type { ExceptionTags } from '#/types.js';

let initialized = false;

/**
 * Resource types to monitor for load failures
 */
const MONITORED_RESOURCE_TAGS = ['IMG', 'SCRIPT', 'LINK', 'AUDIO', 'VIDEO', 'SOURCE'];

/**
 * True for Next.js static chunk/css asset URLs. These resource-load failures
 * (surfacing as capture-phase `error` events on `<script>`/`<link>`) are the ones
 * caused by post-deploy version skew or aborted navigation fetches.
 */
function isNextChunkAsset(src: string): boolean {
    return src.includes('/_next/static/chunks/') || src.includes('/_next/static/css/');
}

/**
 * Builds flat triage tags for a chunk-load error so residual failures can be
 * bucketed in the tracker. Tags are stringified flat downstream
 * (`reportException` does `String(v)` on each) — no nested objects.
 *
 * - `chunkPhase`: `navigation` (page tearing down — likely an aborted fetch) vs
 *   `idle` (page live — a real outage).
 * - `reloadAttempted`: 1 when a reload was already tried this cycle (stale
 *   client that didn't recover → skew), 0 on the first failure.
 * - `visibilityState`/`tearingDown`/`pathname`/`chunkAsset`/`chunkVersion` give
 *   analysts enough to distinguish (a) nav-abort / (b) idle crash / (c) skew.
 */
function buildChunkLoadTags(error: Error | string): ExceptionTags {
    const { chunkAsset, chunkVersion } = extractChunkAsset(error);
    const tags: ExceptionTags = {
        chunkPhase: isPageTearingDown() ? 'navigation' : 'idle',
        visibilityState: typeof document !== 'undefined' ? document.visibilityState : 'unknown',
        tearingDown: isPageTearingDown() ? 1 : 0,
        reloadAttempted: hasReloadedForChunkError() ? 1 : 0,
    };
    if (typeof location !== 'undefined') tags.pathname = location.pathname;
    if (chunkAsset) tags.chunkAsset = chunkAsset;
    if (chunkVersion) tags.chunkVersion = chunkVersion;
    return tags;
}

function getPageOrigin(): string | undefined {
    return typeof location !== 'undefined' ? location.origin : undefined;
}

/**
 * Handles window.onerror - runtime JavaScript errors
 */
function handleWindowError(
    event: Event | string,
    source?: string,
    lineno?: number,
    colno?: number,
    error?: Error,
): boolean {
    // Extract message from event
    const message = typeof event === 'string' ? event : (error?.message ?? 'Unknown error');

    if (shouldIgnoreError(message)) {
        return false;
    }

    // Create error if not provided
    const err = error ?? new Error(message);

    // Classify and capture
    const exceptionId = classifyError(err);
    const isChunk = exceptionId === ExceptionId.CHUNK_LOAD_ERROR;
    const isFlight = exceptionId === ExceptionId.FLIGHT_STREAM_ERROR;

    // Extension / in-app browser scripts. Checks the browser's own error, never
    // the stand-in above, whose stack points at this handler.
    if (!isChunk && !isFlight && isInjectedScriptError(error, { source, pageOrigin: getPageOrigin() })) {
        return false;
    }

    captureException(exceptionId, err, {
        source: source ?? 'unknown',
        lineno: lineno ?? 0,
        colno: colno ?? 0,
        handler: 'window.onerror',
        // Flat triage tags for chunk-load / truncated-flight-stream failures
        // (bundler-independent; chunkAsset parse just comes back empty for #412).
        ...(isChunk || isFlight ? buildChunkLoadTags(err) : {}),
    });

    // Transient chunk-load failures (e.g. Google's renderer flaking on a lazy
    // JS chunk) or truncated RSC streams (React #412) would otherwise bubble to
    // the crash boundary and get indexed as a soft 404. Recover by reloading
    // once per failure cycle. Skips during teardown (aborted fetch) and after
    // one attempt (loop-safe).
    reloadOnceForChunkError(err);

    // Don't prevent default error handling
    return false;
}

/**
 * Handles unhandledrejection - unhandled Promise rejections
 */
function handleUnhandledRejection(event: PromiseRejectionEvent): void {
    const reason = event.reason;

    // Extract error/message from rejection reason
    let error: Error;
    let message: string;

    if (reason instanceof Error) {
        error = reason;
        message = reason.message;
    } else if (typeof reason === 'string') {
        error = new Error(reason);
        message = reason;
    } else {
        message = getErrorMessage(reason);
        error = new Error(message);
    }

    // An aborted fetch rejects with name AbortError and a message like "signal is aborted without reason".
    if (shouldIgnoreError(message) || (reason instanceof Error && reason.name === 'AbortError')) {
        return;
    }

    // Floating iframe-bridge timeouts have no consumer by definition — any
    // caller that cared would have attached a catch — so they never affect UX.
    if (isFloatingBridgeTimeout(message)) {
        return;
    }

    const exceptionId = classifyError(error, ExceptionId.UNHANDLED_REJECTION);
    const isChunk = exceptionId === ExceptionId.CHUNK_LOAD_ERROR;
    const isFlight = exceptionId === ExceptionId.FLIGHT_STREAM_ERROR;

    // Only a rejected Error carries the thrower's stack; other reasons were wrapped here.
    if (
        !isChunk &&
        !isFlight &&
        reason instanceof Error &&
        isInjectedScriptError(reason, { pageOrigin: getPageOrigin() })
    ) {
        return;
    }

    captureException(exceptionId, error, {
        handler: 'unhandledrejection',
        ...(isChunk || isFlight ? buildChunkLoadTags(error) : {}),
    });

    // See handleWindowError: recover from a transient chunk-load failure or a
    // truncated RSC stream (React #412) once before it can bubble to the crash
    // boundary and be indexed as a soft 404.
    reloadOnceForChunkError(error);
}

/**
 * Handles resource loading errors (images, scripts, stylesheets, etc.)
 * Uses capture phase to catch errors before they bubble.
 *
 * Two modes, controlled by config:
 * - Full reporting (`reportResourceLoadErrors !== false`, default): every
 *   monitored resource failure → `RESOURCE_LOAD_ERROR`.
 * - Chunk-only reporting (`reportChunkResourceErrors === true`, opt-in): only
 *   Next.js chunk/css assets are reported, as `CHUNK_LOAD_ERROR` (+ reload
 *   once). Closes the gap left by `reportResourceLoadErrors: false` (which
 *   disables the listener entirely) without re-enabling noisy IMG reporting.
 */
function handleResourceError(event: Event): void {
    const cfg = getExceptionTrackerConfig();
    const reportAll = cfg?.reportResourceLoadErrors !== false;
    const reportChunk = cfg?.reportChunkResourceErrors === true;
    if (!reportAll && !reportChunk) return;

    const target = event.target as HTMLElement | null;

    if (!target || !('tagName' in target)) {
        return;
    }

    const tagName = target.tagName;

    // Only monitor specific resource types
    if (!MONITORED_RESOURCE_TAGS.includes(tagName)) {
        return;
    }

    // Get the failed resource URL
    const src =
        (target as HTMLImageElement).src || (target as HTMLScriptElement).src || (target as HTMLLinkElement).href || '';

    // Skip data URLs and blobs
    if (!src || src.startsWith('data:') || src.startsWith('blob:')) {
        return;
    }

    // Skip if URL is from ignored sources (extensions, analytics)
    if (shouldIgnoreError(src)) {
        return;
    }

    const isChunk = isNextChunkAsset(src);

    // Chunk asset + chunk-only reporting on: report as a chunk-load error and
    // try to recover once. Takes priority over full resource reporting.
    if (isChunk && reportChunk) {
        const error = new Error(`Failed to load ${tagName.toLowerCase()}: ${src}`);
        captureException(ExceptionId.CHUNK_LOAD_ERROR, error, {
            ...buildChunkLoadTags(error),
            resourceType: tagName.toLowerCase(),
            handler: 'resource.error',
        });
        reloadOnceForChunkError(error);
        return;
    }

    // Chunk-only mode with a non-chunk resource: stay silent.
    if (!reportAll) return;

    const error = new Error(`Failed to load ${tagName.toLowerCase()}: ${src}`);

    captureException(ExceptionId.RESOURCE_LOAD_ERROR, error, {
        resourceType: tagName.toLowerCase(),
        resourceUrl: src.substring(0, 500), // Truncate long URLs
        handler: 'resource.error',
    });
}

/**
 * Initializes global error handlers for comprehensive client-side error capturing.
 * Safe to call multiple times - will only initialize once.
 */
export function initGlobalErrorHandlers(): void {
    if (initialized) {
        return;
    }

    if (typeof window === 'undefined') {
        return;
    }

    console.info(`[initGlobalErrorHandlers] init global error handlers`);

    // Track page teardown so chunk-load recovery can skip aborted navigation
    // fetches (and resets on bfcache restore so idle crashes still recover).
    installPageLifecycleListeners();

    // Runtime JavaScript errors
    window.onerror = handleWindowError;

    // Unhandled Promise rejections
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    // Resource loading errors (capture phase to catch before bubble). Registered
    // when full reporting is on (default) OR chunk-only reporting is opted in.
    const cfg = getExceptionTrackerConfig();
    if (cfg?.reportResourceLoadErrors !== false || cfg?.reportChunkResourceErrors === true) {
        window.addEventListener('error', handleResourceError, true);
    }

    // Auto-breadcrumb hooks (fetch/xhr/navigation/console/click). Idempotent, gated
    // by config flags. Installed here so both apps get breadcrumbs with no extra wiring.
    installAutoBreadcrumbHooks();

    initialized = true;
}
