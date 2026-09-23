import { ExceptionId } from '#/enums.js';

/**
 * Detects if error is a Next.js chunk loading failure
 */
export function isChunkLoadError(error: Error | string): boolean {
    const message = typeof error === 'string' ? error : error.message;
    return (
        message.includes('Loading chunk') ||
        message.includes('ChunkLoadError') ||
        message.includes('Loading CSS chunk') ||
        message.includes('Failed to fetch dynamically imported module') ||
        // Turbopack (Next.js 16 default bundler) reports chunk-load failures as:
        // "Failed to load chunk /_next/static/chunks/x.js?dpl=dpl_x from module 123"
        message.includes('Failed to load chunk')
    );
}

/**
 * Parsed asset + version from a chunk-load error message. `undefined` keys when
 * nothing could be parsed. Used for triage tags so analysts can bucket residual
 * failures (e.g. a `chunkVersion` that mismatches the current deploy = skew).
 */
export interface ChunkAsset {
    /** Failing chunk path without query string, e.g. `/_next/static/chunks/x.js`. */
    chunkAsset?: string;
    /** Deployment/version suffix, e.g. the `dpl_xxx` from `?dpl=dpl_xxx`. */
    chunkVersion?: string;
}

/**
 * Extracts the failing chunk asset path and the deployment/version suffix from a
 * chunk-load error message. Bundler-agnostic:
 *
 * - Turbopack (Next 16): "Failed to load chunk /_next/static/chunks/x.js?dpl=dpl_x from module 123"
 * - Webpack: "Loading chunk 123 failed. (/static/chunks/123.[hash].js)"
 *
 * Returns `{}` when nothing matches.
 */
export function extractChunkAsset(error: Error | string): ChunkAsset {
    const message = typeof error === 'string' ? error : error.message;
    const result: ChunkAsset = {};

    // Asset path: a path-like token under /static or /_next/static, stopping at
    // the query string (`?`), fragment (`#`), closing paren, quote, or whitespace.
    const assetMatch = message.match(/(\/(?:_next\/)?static\/[^\s'"?#)]+)/);
    if (assetMatch) {
        result.chunkAsset = assetMatch[1];
    }

    // Version: the `dpl` deployment id Next bakes onto chunk URLs
    // (`deploymentId: process.env.VERCEL_DEPLOYMENT_ID`). Stop at the next
    // delimiter (`&`, `#`, `)`, quote, whitespace).
    const versionMatch = message.match(/[?&]dpl=([^&#\s)'"]+)/);
    if (versionMatch) {
        result.chunkVersion = versionMatch[1];
    }

    return result;
}

/**
 * Detects if error is a truncated/closed RSC (Flight) stream — React error #412.
 *
 * Thrown by the Flight client when the server stream closes while rows are
 * still pending (partial/truncated RSC payload during a client navigation;
 * see vercel/next.js#97337). Prod builds report the minified code, dev builds
 * the full sentence. NOT a hydration mismatch (#418/#425) — those don't match.
 */
export function isFlightStreamError(error: Error | string): boolean {
    const message = typeof error === 'string' ? error : error.message;
    // Negative lookahead so a hypothetical #4120 can't match #412.
    return /Minified React error #412(?!\d)/.test(message) || message.includes('Connection closed.');
}

/**
 * Detects if error is a network connectivity issue
 */
function isNetworkError(error: Error | string): boolean {
    const message = typeof error === 'string' ? error : error.message;
    return (
        message.includes('NetworkError') ||
        message.includes('Failed to fetch') ||
        message.includes('Network request failed') ||
        message.includes('net::ERR_') ||
        message.includes('Load failed')
    );
}

/**
 * Classifies an error and returns the appropriate ExceptionId.
 * @param defaultId - Fallback when error is neither chunk nor network (default: RUNTIME_ERROR)
 */
export function classifyError(error: Error, defaultId: ExceptionId = ExceptionId.RUNTIME_ERROR): ExceptionId {
    if (isChunkLoadError(error)) {
        return ExceptionId.CHUNK_LOAD_ERROR;
    }
    if (isFlightStreamError(error)) {
        return ExceptionId.FLIGHT_STREAM_ERROR;
    }
    if (isNetworkError(error)) {
        return ExceptionId.NETWORK_ERROR;
    }
    return defaultId;
}
