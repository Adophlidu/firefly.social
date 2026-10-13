import { FIREFLY_USER_AGENT, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { STATUS } from '@dimensiondev/enums';
import { envs, SITE_URL } from '@dimensiondev/envs/web';
import { bom } from '@dimensiondev/utils/bom';
import { ForbiddenError, NetworkError } from '@dimensiondev/utils/error';
import {
    FIREFLY_DEV_KEY_HEADER,
    isFireflyApiOrigin,
    isFireflyDevKeyOrigin,
    readFireflyDevKey,
} from '@dimensiondev/utils/fireflyDevKey';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { isServer } from '@tanstack/react-query';
import urlcat from 'urlcat';

import { FetchError } from '#/constants/error.js';
import { EVENT_FIREFLY_SESSION_FORBIDDEN } from '#/constants/event.js';
import { addHeaders } from '#/helpers/addHeader.js';
import { dispatchCustomEvent } from '#/helpers/dispatchCustomEvents.js';
import { getResponseText } from '#/helpers/getResponseText.js';
import { isOwnDeploymentUrl } from '#/helpers/isOwnDeploymentUrl.js';
import { logger } from '#/libs/Logger.js';

const { fetch: originalFetch } = globalThis;

function isDevKeyGateEnabled() {
    return envs.external.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE === STATUS.Enabled;
}

function isFireflyLandApi(url: URL) {
    return ['https://api.firefly.land', 'https://api-dev.firefly.land'].includes(url.origin);
}

function isStaticMedia(url: URL) {
    // Static S3 content doesn't need API headers
    return ['https://media.firefly.land'].includes(url.origin);
}

function resolveRequestUrl(input: RequestInfo | URL) {
    if (input instanceof URL) return input;

    const urlFromInput = input instanceof Request ? input.url : input;
    const url = isServer && urlFromInput.startsWith('/') ? urlcat(SITE_URL, urlFromInput) : urlFromInput;
    return parseUrl(url, { autoFixProtocol: false });
}

// Renders the request URL for error messages. The query string is stripped so
// tokens in params (e.g. the Farcaster signer token) never leak into toasts or
// reports; client-relative paths are resolved against the current origin,
// which resolveRequestUrl only does server-side.
function describeRequestUrl(u: URL | null, input: RequestInfo | URL) {
    if (u) return `${u.origin}${u.pathname}`;
    if (typeof input === 'string' && input.startsWith('/') && bom.location) {
        const parsed = parseUrl(urlcat(bom.location.origin, input), { autoFixProtocol: false });
        if (parsed) return `${parsed.origin}${parsed.pathname}`;
    }
    return '(unknown url)';
}

function patchServerHeaders(headers: HeadersInit | undefined, u: URL) {
    const fireflyHeaders = isFireflyApiOrigin(u)
        ? {
              Referer: SITE_URL_OFFICIAL,
              'User-Agent': FIREFLY_USER_AGENT,
          }
        : null;
    // Server-side requests (shared `use cache` entries, prerenders) have no visitor key to
    // forward, so they send the deployment's own; the proxy keeps out visitors without it.
    const devKeyHeaders =
        isDevKeyGateEnabled() && isFireflyDevKeyOrigin(u) && envs.internal.FIREFLY_DEV_KEY
            ? { [FIREFLY_DEV_KEY_HEADER]: envs.internal.FIREFLY_DEV_KEY }
            : null;
    // The bypass secret is only meant for our own deployment; sending it to
    // every host handed it to every third-party API we call server-side.
    const bypassHeaders =
        process.env.VERCEL_AUTOMATION_BYPASS_SECRET && isOwnDeploymentUrl(u)
            ? {
                  'x-vercel-protection-bypass': process.env.VERCEL_AUTOMATION_BYPASS_SECRET,
              }
            : null;

    return addHeaders(headers ?? {}, {
        ...fireflyHeaders,
        ...devKeyHeaders,
        ...bypassHeaders,
    });
}

function patchClientHeaders(headers: HeadersInit | undefined, u: URL | null) {
    if (!u || !isDevKeyGateEnabled() || !isFireflyDevKeyOrigin(u)) return headers;
    const key = readFireflyDevKey();
    return key ? addHeaders(headers ?? {}, { [FIREFLY_DEV_KEY_HEADER]: key }) : headers;
}

const SERVER_FETCH_TIMEOUT = 15 * 1000;
const CLIENT_FETCH_TIMEOUT = 3 * 60 * 1000;

function defaultFetcher(input: RequestInfo | URL, init?: RequestInit | undefined) {
    const u = resolveRequestUrl(input);
    // Next may install its fetch wrapper after this module loads.
    const fetcher = isServer ? globalThis.fetch : originalFetch;
    return fetcher(input, {
        ...init,
        signal: init?.signal ?? AbortSignal.timeout(isServer ? SERVER_FETCH_TIMEOUT : CLIENT_FETCH_TIMEOUT),
        // `originalFetch` predates the dev-key fetch wrapper, so the client header is added here too.
        headers: u && isServer ? patchServerHeaders(init?.headers, u) : patchClientHeaders(init?.headers, u),
    });
}

export interface NextFetchersOptions {
    /** Label the request as static media */
    forceStaticMedia?: boolean;
    /** Threat non-2?? as valid response */
    noStrictOK?: boolean;
    /** Avoid adding a content-type when fetching JSON. */
    noDefaultContentType?: boolean;
}

async function executeFetch(
    input: RequestInfo | URL,
    init: RequestInit | undefined,
    options: NextFetchersOptions | undefined,
    u: URL | null,
): Promise<Response> {
    let response: Response;

    try {
        response = await defaultFetcher(u ?? input, init);
    } catch (error) {
        if (error instanceof TypeError && error.message.includes('fetch')) {
            // `${error}` stringifies as "TypeError: <message>", keeping the raw
            // browser error class in the report detail.
            throw new NetworkError(`Failed to fetch ${describeRequestUrl(u, input)}: ${error}`);
        }
        throw error;
    }

    // If the request is not successful and the network is offline, throw a network error
    if (!response.ok && bom.navigator?.onLine === false) {
        throw new NetworkError(`Request failed while offline: ${describeRequestUrl(u, input)}`);
    }

    // On client side, the <AuthGuard /> warning will be triggered when a firefly api request is 403 forbidden
    if (response.status === 403 && bom.document && u && isFireflyLandApi(u)) {
        dispatchCustomEvent(EVENT_FIREFLY_SESSION_FORBIDDEN);
        throw new ForbiddenError();
    }

    // If the request is not successful and the noStrictOK option is not set, throw a fetch error
    if (!response.ok && !options?.noStrictOK) {
        const text = await getResponseText(response);

        const fetchError = FetchError.from(input, init, response, text);
        fetchError.toThrow();
    }
    return response;
}

export async function fetch(
    input: RequestInfo | URL,
    init?: RequestInit,
    options?: NextFetchersOptions,
): Promise<Response> {
    const u = resolveRequestUrl(input);

    // Static media skips API headers and response handling.
    if ((u && isStaticMedia(u)) || options?.forceStaticMedia) {
        if (!options?.forceStaticMedia) {
            logger.warn(
                `[fetch] try to fetch a static media (url=${u?.toString()}), better use the native fetch directly to avoid unnecessary overhead.`,
            );
        }
        const fetcher = isServer ? globalThis.fetch : originalFetch;
        return fetcher(input, init);
    }

    return executeFetch(input, init, options, u);
}
