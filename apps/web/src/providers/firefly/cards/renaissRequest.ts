import { parseJson } from '@dimensiondev/utils/parseJson';
import { type FireflyResponse, resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { RENAISS_NETWORK } from '#/constants/cards.js';
import { FetchError, FireflyApiDataError } from '#/constants/error.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { settings } from '#/settings/index.js';

export type RenaissQuery = Record<string, string | number | boolean | null | undefined>;

interface RenaissRequestOptions {
    /** `true` for JWT routes; public routes pass `false` so they never wait on a session. */
    withSession?: boolean;
    /**
     * Send the JWT once, without the session's 401 refresh-and-retry. For hosted EOA submissions: they must
     * never be re-sent, and their 401 envelopes (2652 / 2653, payment PIN) are not session errors,
     * so they must not sign the user out.
     */
    singleShot?: boolean;
    signal?: AbortSignal;
}

function compactQuery(query?: RenaissQuery) {
    return Object.fromEntries(Object.entries(query ?? {}).filter(([, value]) => value !== undefined && value !== null));
}

/**
 * `${FIREFLY_ROOT_URL}/v1/renaiss/<path>?network=<env>`. `:name` segments in `path` are filled
 * (and encoded) from `query`; the rest become query parameters.
 */
export function getRenaissUrl(path: string, query?: RenaissQuery) {
    return urlcat(settings.FIREFLY_ROOT_URL, `/v1/renaiss/${path}`, {
        ...compactQuery(query),
        network: RENAISS_NETWORK,
    });
}

/** Keeps `data` of a failed envelope (Renaiss puts the upstream reason there). */
function resolveRenaissResponse<T>(response: FireflyResponse<T>): T {
    const error = FireflyApiDataError.fromEnvelope(response);
    if (error) throw error;
    return resolveFireflyResponseData(response);
}

async function fetchSingleShot<T>(url: string, init: RequestInit, signal?: AbortSignal) {
    const token = await fireflySessionHolder.getAccessToken(signal);
    return fetchJson<T>(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
}

async function requestRenaiss<T>(url: string, init: RequestInit, options: RenaissRequestOptions, withSession: boolean) {
    let response: FireflyResponse<T>;
    try {
        response = options.singleShot
            ? await fetchSingleShot<FireflyResponse<T>>(url, init, options.signal)
            : await fireflySessionHolder.fetch<FireflyResponse<T>>(url, init, { withSession });
    } catch (error) {
        // Error envelopes come with 4xx/5xx statuses (2700 is a 429), so fetch throws before we see them.
        if (error instanceof FetchError) {
            throw FireflyApiDataError.fromEnvelope(parseJson(error.text), error.status) ?? error;
        }
        throw error;
    }

    return resolveRenaissResponse(response);
}

export function renaissGet<T>(path: string, query?: RenaissQuery, options?: RenaissRequestOptions) {
    return requestRenaiss<T>(
        getRenaissUrl(path, query),
        { method: 'GET', signal: options?.signal },
        options ?? {},
        options?.withSession ?? false,
    );
}

/** The payment-PIN field of a hosted EOA submission's body; nothing when the user needs no PIN. */
export function withPrivyCodeHash(privyCodeHash?: string) {
    return privyCodeHash ? { privy_code_hash: privyCodeHash } : {};
}

/** JWT by default; `network` is merged into the JSON body. */
export function renaissPost<T>(path: string, body?: Record<string, unknown>, options?: RenaissRequestOptions) {
    return requestRenaiss<T>(
        urlcat(settings.FIREFLY_ROOT_URL, `/v1/renaiss/${path}`),
        { method: 'POST', body: JSON.stringify({ ...body, network: RENAISS_NETWORK }), signal: options?.signal },
        options ?? {},
        options?.withSession ?? true,
    );
}
