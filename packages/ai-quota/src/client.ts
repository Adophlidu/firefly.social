import { type FireflyResponse, resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';

import type { AiQuota, AiRedeemResult, AiRedemption, AiWhitelist } from '#/types.js';

const DEFAULT_CACHE_TTL_MS = 60_000;
/** Soft gets skip the network this long after a failure so a dead API is not hammered. */
const DEFAULT_ERROR_COOLDOWN_MS = 15_000;
/** A hung request would otherwise leave callers spinning forever. */
const DEFAULT_REQUEST_TIMEOUT_MS = 20_000;

export interface CreateAiQuotaClientOptions {
    /** Firefly API origin, or a getter when the app switches between prod/dev hosts. */
    baseUrl: string | (() => string);
    getAccessToken: () => Promise<string | null>;
    /** Soft `getQuota` / `getRedemptions` reuse a result younger than this. Default 60s. */
    cacheTtlMs?: number;
    /** Soft gets reuse a failed result younger than this. Default 15s. `force` bypasses it. */
    errorCooldownMs?: number;
    /** Aborts a request after this long. Default 20s. */
    requestTimeoutMs?: number;
    /** Override `fetch` in tests. */
    fetch?: typeof globalThis.fetch;
}

export interface AiQuotaClientSnapshot {
    quota: AiQuota | null;
    redemptions: AiRedemption[] | null;
    error: Error | null;
    isLoading: boolean;
    quotaUpdatedAt: number | null;
    redemptionsUpdatedAt: number | null;
}

export interface AiQuotaClient {
    getQuota(options?: { force?: boolean }): Promise<AiQuota>;
    getRedemptions(options?: { force?: boolean }): Promise<AiRedemption[]>;
    redeemCode(code: string): Promise<AiRedeemResult>;
    getWhitelistStatus(): Promise<AiWhitelist>;
    joinWhitelist(): Promise<AiWhitelist>;
    peekQuota(): AiQuota | null;
    getSnapshot(): AiQuotaClientSnapshot;
    subscribe(listener: () => void): () => void;
}

function resolveBaseUrl(baseUrl: string | (() => string)) {
    return typeof baseUrl === 'function' ? baseUrl() : baseUrl;
}

function joinUrl(baseUrl: string, path: string) {
    return `${baseUrl.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

function defaultFetch(input: RequestInfo | URL, init?: RequestInit) {
    // Resolve `globalThis.fetch` per call so app-level wrappers installed after
    // this module loads (e.g. `installFireflyDevKeyFetch`) still apply. Binding
    // at create time freezes the pre-wrapper fetch.
    return globalThis.fetch(input, init);
}

/**
 * Single-flights `fetcher`. A forced call does not settle for a soft request that is
 * already in flight: that one may predate the change that asked for the refresh.
 */
function createSingleFlight<T>(fetcher: () => Promise<T>) {
    let inFlight: Promise<T> | null = null;
    let inFlightForced = false;
    let queued: Promise<T> | null = null;

    const start = (force: boolean) => {
        inFlightForced = force;
        inFlight = fetcher().finally(() => {
            inFlight = null;
        });
        return inFlight;
    };

    return (force: boolean): Promise<T> => {
        if (!inFlight) return start(force);
        if (!force || inFlightForced) return inFlight;

        const settled = inFlight.then(
            () => undefined,
            () => undefined,
        );
        queued ??= settled.then(() => {
            queued = null;
            return inFlight ?? start(true);
        });
        return queued;
    };
}

export function createAiQuotaClient(options: CreateAiQuotaClientOptions): AiQuotaClient {
    const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
    const errorCooldownMs = options.errorCooldownMs ?? DEFAULT_ERROR_COOLDOWN_MS;
    const fetchImpl = options.fetch ?? defaultFetch;
    const requestTimeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;

    let quota: AiQuota | null = null;
    let redemptions: AiRedemption[] | null = null;
    let error: Error | null = null;
    let isLoading = false;
    let quotaUpdatedAt: number | null = null;
    let redemptionsUpdatedAt: number | null = null;
    let quotaErrorUntil = 0;
    let redemptionsErrorUntil = 0;

    // Stable reference for useSyncExternalStore; recreating each call loops React.
    let snapshot: AiQuotaClientSnapshot = {
        quota: null,
        redemptions: null,
        error: null,
        isLoading: false,
        quotaUpdatedAt: null,
        redemptionsUpdatedAt: null,
    };

    const listeners = new Set<() => void>();

    const publish = () => {
        snapshot = {
            quota,
            redemptions,
            error,
            isLoading,
            quotaUpdatedAt,
            redemptionsUpdatedAt,
        };
        for (const listener of listeners) listener();
    };

    const getSnapshot = (): AiQuotaClientSnapshot => snapshot;

    const setLoading = (next: boolean) => {
        if (isLoading === next) return;
        isLoading = next;
        publish();
    };

    async function request<T>(path: string, init?: RequestInit): Promise<T> {
        const token = await options.getAccessToken();
        const headers = new Headers(init?.headers);
        headers.set('Accept', 'application/json');
        if (token) headers.set('Authorization', `Bearer ${token}`);
        if (init?.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

        const response = await fetchImpl(joinUrl(resolveBaseUrl(options.baseUrl), path), {
            ...init,
            headers,
            signal: init?.signal ?? AbortSignal.timeout(requestTimeoutMs),
        });
        const body = (await response.json()) as FireflyResponse<T>;
        return resolveFireflyResponseData(body);
    }

    async function fetchQuota(): Promise<AiQuota> {
        setLoading(true);
        try {
            const next = await request<AiQuota>('/v1/ai/quota');
            quota = next;
            quotaUpdatedAt = Date.now();
            quotaErrorUntil = 0;
            error = null;
            publish();
            return next;
        } catch (cause) {
            error = cause instanceof Error ? cause : new Error(String(cause));
            quotaErrorUntil = Date.now() + errorCooldownMs;
            publish();
            throw error;
        } finally {
            setLoading(false);
        }
    }

    const requestQuota = createSingleFlight(fetchQuota);

    async function getQuota({ force = false }: { force?: boolean } = {}): Promise<AiQuota> {
        const now = Date.now();
        if (!force && quota && quotaUpdatedAt !== null && now - quotaUpdatedAt < cacheTtlMs) {
            return quota;
        }
        if (!force && error && now < quotaErrorUntil) {
            throw error;
        }
        return requestQuota(force);
    }

    async function fetchRedemptions(): Promise<AiRedemption[]> {
        setLoading(true);
        try {
            const next = (await request<{ items: AiRedemption[] }>('/v1/ai/redemptions')).items;
            redemptions = next;
            redemptionsUpdatedAt = Date.now();
            redemptionsErrorUntil = 0;
            error = null;
            publish();
            return next;
        } catch (cause) {
            error = cause instanceof Error ? cause : new Error(String(cause));
            redemptionsErrorUntil = Date.now() + errorCooldownMs;
            publish();
            throw error;
        } finally {
            setLoading(false);
        }
    }

    const requestRedemptions = createSingleFlight(fetchRedemptions);

    async function getRedemptions({ force = false }: { force?: boolean } = {}): Promise<AiRedemption[]> {
        const now = Date.now();
        if (!force && redemptions && redemptionsUpdatedAt !== null && now - redemptionsUpdatedAt < cacheTtlMs) {
            return redemptions;
        }
        if (!force && error && now < redemptionsErrorUntil) {
            throw error;
        }
        return requestRedemptions(force);
    }

    return {
        getQuota,
        getRedemptions,
        async redeemCode(code: string) {
            const result = await request<AiRedeemResult>('/v1/ai/redeem-code', {
                method: 'POST',
                body: JSON.stringify({ code }),
            });
            // A redeem changes both balances and history; drop soft caches.
            quotaUpdatedAt = null;
            redemptionsUpdatedAt = null;
            publish();
            return result;
        },
        getWhitelistStatus() {
            return request<AiWhitelist>('/v1/ai/whitelist/status');
        },
        joinWhitelist() {
            return request<AiWhitelist>('/v1/ai/whitelist/join', {
                method: 'POST',
                body: JSON.stringify({}),
            });
        },
        peekQuota() {
            return quota;
        },
        getSnapshot,
        subscribe(listener) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}
