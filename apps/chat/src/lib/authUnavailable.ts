import { EVE_HOST } from '#/constants.js';

/** Firefly could not be reached to check the login. The token is not rejected. */
const AUTH_UNAVAILABLE = 'auth_unavailable';
// The agent sends `Retry-After: 5`. Cross-origin responses do not expose that
// header, so a missing one waits the same five seconds.
const DEFAULT_RETRY_AFTER_MS = 5_000;
const MAX_RETRY_AFTER_MS = 30_000;
/** First try plus two waits. A longer outage surfaces as the last 503. */
const MAX_ATTEMPTS = 3;

const INSTALLED = '__fireflyAuthUnavailableRetry';

function retryAfterMs(header: string | null): number {
    const seconds = header === null ? Number.NaN : Number(header);
    if (!Number.isFinite(seconds) || seconds < 0) return DEFAULT_RETRY_AFTER_MS;
    return Math.min(seconds * 1000, MAX_RETRY_AFTER_MS);
}

function sleep(ms: number, signal?: AbortSignal | null): Promise<void> {
    if (ms <= 0) return Promise.resolve();
    if (signal?.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'));
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            signal?.removeEventListener('abort', onAbort);
            resolve();
        }, ms);

        function onAbort() {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
        }

        signal?.addEventListener('abort', onAbort, { once: true });
    });
}

function errorCode(body: unknown): string | undefined {
    if (typeof body !== 'object' || body === null || !('code' in body)) return undefined;
    return typeof body.code === 'string' ? body.code : undefined;
}

async function isAuthUnavailable(response: Response): Promise<boolean> {
    if (response.status !== 503) return false;

    try {
        return errorCode(await response.clone().json()) === AUTH_UNAVAILABLE;
    } catch {
        return false;
    }
}

/** A string or blob body can be sent again. A `Request`, or a stream, cannot. */
function canReplay(input: RequestInfo | URL, init?: RequestInit): boolean {
    if (typeof Request !== 'undefined' && input instanceof Request) return false;
    const body = init?.body;
    if (body === null || body === undefined || typeof body === 'string') return true;
    if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) return true;
    if (typeof Blob !== 'undefined' && body instanceof Blob) return true;
    if (typeof FormData !== 'undefined' && body instanceof FormData) return true;
    if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) return true;
    return false;
}

/**
 * Re-sends a request the agent answered `503 auth_unavailable`. That answer
 * means Firefly could not check the login; the request never ran, and the
 * token stays.
 */
export async function fetchRetryingAuthUnavailable(
    fetchImpl: typeof fetch,
    input: RequestInfo | URL,
    init?: RequestInit,
): Promise<Response> {
    for (let attempt = 1; ; attempt += 1) {
        const response = await fetchImpl(input, init);
        if (attempt >= MAX_ATTEMPTS || !canReplay(input, init) || !(await isAuthUnavailable(response))) return response;
        await sleep(retryAfterMs(response.headers.get('retry-after')), init?.signal);
    }
}

function requestUrl(input: RequestInfo | URL): string {
    if (typeof input === 'string') return input;
    if (input instanceof URL) return input.toString();
    return input.url;
}

/**
 * Wraps `fetch` so eve's own client, which calls it directly, retries the same
 * way `/api/*` does. Idempotent across reloads of this module.
 */
export function installAuthUnavailableRetry(): void {
    const target = globalThis as typeof globalThis & { [INSTALLED]?: true };
    if (target[INSTALLED]) return;
    target[INSTALLED] = true;
    const native = target.fetch.bind(target);
    target.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
        if (!requestUrl(input).startsWith(EVE_HOST)) return native(input, init);
        return fetchRetryingAuthUnavailable(native, input, init);
    }) as typeof fetch;
}
