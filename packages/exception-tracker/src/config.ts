import { configureBreadcrumbs } from '#/core/breadcrumbs.js';

export interface UserContext {
    user_id?: string;
    twitter_username?: string;
    lens_handle?: string;
    farcaster_id?: string;
    bsky_id?: string;
    evm_wallet_address?: string;
    solana_wallet_address?: string;
}

export interface ClientReportConfig {
    version?: string;
    commitHash?: string;
    environment: string;
    vercelEnvironment?: string;
    beaconUrl: string;
    serviceName?: string;
    getBom: () => {
        navigator?: Navigator | null;
        location?: Location | null;
        window?: (Window & Record<string, unknown>) | null;
    };
    getUrls: () => {
        rootUrl?: string;
        siteUrl?: string;
        frameServerUrl?: string;
    };
}

export interface ServerReportConfig {
    baseUrl: string;
    version?: string;
    commitHash?: string;
    environment: string;
    vercelEnvironment?: string;
    serviceName?: string;
}

/** String = substring match (includes), RegExp = regex test */
export type IgnoredErrorPattern = string | RegExp;

export interface ExceptionTrackerConfig {
    /**
     * When `false`, no events are sent (client beacon or server `fetch`).
     * Default is effectively `true` when omitted. Same idea as Sentry’s `enabled`.
     */
    enabled?: boolean;
    getClient?: () => ClientReportConfig | undefined;
    getServer?: () => ServerReportConfig | undefined;
    getUserContext?: () => UserContext;
    /** Error message patterns to ignore. Strings use substring match; RegExp uses regex test. Merged with built-in defaults. */
    ignoredErrors?: IgnoredErrorPattern[];
    /**
     * When `false`, skips registering the capture-phase listener for failed IMG/SCRIPT/LINK/etc. loads.
     * Defaults to `true` when omitted (backward compatible).
     */
    reportResourceLoadErrors?: boolean;
    /**
     * When `true`, reports *only* Next.js chunk/css asset load failures (from
     * static `<script>`/`<link>`) as `CHUNK_LOAD_ERROR` and attempts a one-shot
     * reload, leaving all other resource failures (IMG/etc.) silent. Closes the
     * gap left by `reportResourceLoadErrors: false` (which disables the listener
     * entirely) without re-introducing noisy full resource reporting.
     * Defaults to `false` when omitted (backward compatible). Wallet/SDK don't
     * set it, so they are unaffected.
     */
    reportChunkResourceErrors?: boolean;
    /**
     * Sync resolver returning the active OTel span's `{ traceId, spanId }`.
     * Lets an exception report link to its upstream fetch/render spans.
     * `undefined` when no span is active. See `resolveTraceContextSync()`.
     */
    getTraceContext?: () => { traceId?: string; spanId?: string } | undefined;
    /** Base URL of the trace viewer; when set, the dashboard renders a deep link per exception. */
    traceViewerUrl?: string;
    /**
     * Breadcrumb capture configuration.
     * - `enabled`: master switch (default `true`).
     * - `max`: ring-buffer cap (default `50`).
     * - `auto*`: gate each auto-capture hook (default: navigation/fetch/xhr/console ON, click OFF).
     */
    breadcrumbs?: {
        enabled?: boolean;
        max?: number;
        autoNavigation?: boolean;
        autoFetch?: boolean;
        autoXhr?: boolean;
        autoConsole?: boolean;
        autoClick?: boolean;
    };
}

let config: ExceptionTrackerConfig | null = null;

export function configureExceptionTracker(c: ExceptionTrackerConfig): void {
    console.info(`[configureExceptionTracker] set config`, c);
    config = c;
    // Mirror breadcrumb cap + master switch into the store.
    configureBreadcrumbs({
        enabled: c.breadcrumbs?.enabled,
        max: c.breadcrumbs?.max,
    });
}

export function getExceptionTrackerConfig(): ExceptionTrackerConfig | null {
    return config;
}

/** `false` only when `configureExceptionTracker({ enabled: false })`; omitted or `true` allows sending. */
export function isExceptionTrackerEnabled(): boolean {
    return getExceptionTrackerConfig()?.enabled !== false;
}
