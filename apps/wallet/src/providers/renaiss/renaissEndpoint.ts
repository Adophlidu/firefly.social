import { envs } from '@dimensiondev/envs/wallet';
import { FireflyApiError } from '@dimensiondev/utils/error';
import urlcat from 'urlcat';

import { RENAISS_NETWORK } from '#/constants/cards.js';
import { fireflySessionTokenAtom } from '#/store/fireflySession.js';
import { store } from '#/store/index.js';

export type RenaissQuery = Record<string, string | number | boolean | null | undefined>;

interface RenaissRequestOptions {
    /** Sends the Firefly session token; `true` for the JWT routes (account, deposit, withdraw, buyback). */
    auth?: boolean;
    signal?: AbortSignal;
}

/**
 * A failed `/v1/renaiss/*` envelope. `code` is the Firefly code (2700 = createAccount in progress,
 * 2699/2704 = no account); `upstreamCode` is Renaiss' reason from `data.code`
 * (e.g. `INSUFFICIENT_USDT_AMOUNT`).
 */
export class RenaissApiError extends FireflyApiError {
    override name = 'RenaissApiError';

    constructor(
        message: string,
        code?: number,
        public readonly upstreamCode?: string,
        public readonly status?: number,
    ) {
        super(message, code);
    }
}

function compactQuery(query?: RenaissQuery) {
    return Object.fromEntries(Object.entries(query ?? {}).filter(([, value]) => value !== undefined && value !== null));
}

/**
 * `${FIREFLY_ROOT_URL}/v1/renaiss/<path>?network=<env>`. `:name` segments in `path` are filled
 * (and encoded) from `query`; the rest become query parameters.
 */
function getRenaissUrl(path: string, query?: RenaissQuery) {
    return urlcat(envs.external.NEXT_PUBLIC_FIREFLY_ROOT_URL, `/v1/renaiss/${path}`, {
        ...compactQuery(query),
        network: RENAISS_NETWORK,
    });
}

function toRenaissApiError(envelope: unknown, status: number): RenaissApiError | null {
    if (!envelope || typeof envelope !== 'object') return null;
    const { code, error, data } = envelope as { code?: unknown; error?: unknown; data?: unknown };
    const numericCode = typeof code === 'number' ? code : undefined;
    if (!error && (numericCode === undefined || numericCode === 0)) return null;

    const details = data && typeof data === 'object' ? (data as { code?: unknown; message?: unknown }) : undefined;
    const message =
        (Array.isArray(error) ? error.find((x) => typeof x === 'string') : typeof error === 'string' ? error : '') ||
        (typeof details?.message === 'string' ? details.message : '') ||
        'Unknown error';
    const upstreamCode = typeof details?.code === 'string' ? details.code : undefined;
    return new RenaissApiError(message, numericCode, upstreamCode, status);
}

async function requestRenaiss<T>(url: string, init: RequestInit, auth: boolean): Promise<T> {
    const token = auth ? store.get(fireflySessionTokenAtom) : null;
    const response = await fetch(url, {
        ...init,
        headers: {
            ...(init.body ? { 'Content-Type': 'application/json' } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });
    // Error envelopes come with 4xx/5xx statuses (2700 is a 429), so read the body before the status.
    const envelope: unknown = await response.json().catch(() => undefined);

    const error = toRenaissApiError(envelope, response.status);
    if (error) throw error;
    if (!response.ok || !envelope || typeof envelope !== 'object') {
        throw new RenaissApiError(
            `Request failed with status ${response.status}`,
            undefined,
            undefined,
            response.status,
        );
    }
    return (envelope as { data: T }).data;
}

/** Public by default; pass `auth: true` for JWT routes. */
export function renaissGet<T>(path: string, query?: RenaissQuery, options?: RenaissRequestOptions) {
    return requestRenaiss<T>(
        getRenaissUrl(path, query),
        { method: 'GET', signal: options?.signal },
        options?.auth ?? false,
    );
}

/** JWT by default; `network` is merged into the JSON body. */
export function renaissPost<T>(path: string, body?: Record<string, unknown>, options?: RenaissRequestOptions) {
    return requestRenaiss<T>(
        urlcat(envs.external.NEXT_PUBLIC_FIREFLY_ROOT_URL, `/v1/renaiss/${path}`),
        { method: 'POST', body: JSON.stringify({ ...body, network: RENAISS_NETWORK }), signal: options?.signal },
        options?.auth ?? true,
    );
}
