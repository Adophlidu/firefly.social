import { FIREFLY_DEV_KEY_HEADER, isFireflyDevKeyOrigin, readFireflyDevKey } from '@dimensiondev/utils/fireflyDevKey';

import { getFireflyApiUrl } from '#/constants/fireflyApiUrl.js';
import { getFireflyToken } from '#/helpers/getFireflyToken.js';
import type { FireflyApiResponse } from '#/types/fireflyApi.js';

function resolveFireflyApiData<T>(response: FireflyApiResponse<T>, allowNullData = false): T {
    if (response.error?.length) {
        throw new Error(response.error[0] ?? 'Unknown error');
    }
    if (response.data === undefined || (response.data === null && !allowNullData)) {
        throw new Error('Response data not found');
    }
    return response.data;
}

type FireflyApiQuery = Record<string, string | number | boolean | undefined | null>;

export interface RequestFireflyApiOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    query?: FireflyApiQuery;
    body?: unknown;
    /** Attach Authorization Bearer token. Default true; `'optional'` sends it only when signed in. */
    auth?: boolean | 'optional';
    /** Pass a JSON `null` payload through instead of throwing (absent `data` still throws). */
    allowNullData?: boolean;
    signal?: AbortSignal;
}

function buildFireflyUrl(path: string, query?: FireflyApiQuery): URL {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${getFireflyApiUrl()}${normalizedPath}`);

    if (query) {
        for (const [key, value] of Object.entries(query)) {
            if (value !== undefined && value !== null) {
                url.searchParams.set(key, String(value));
            }
        }
    }

    return url;
}

/** Authenticated Firefly API request with `{ code, data, error }` unwrap. */
export async function requestFireflyApi<T>(path: string, options: RequestFireflyApiOptions = {}): Promise<T> {
    const { method = 'GET', query, body, auth = true, allowNullData = false, signal } = options;
    const url = buildFireflyUrl(path, query);
    const headers: Record<string, string> = {};

    if (auth) {
        const token = auth === 'optional' ? await getFireflyToken().catch(() => null) : await getFireflyToken();
        if (token) headers.Authorization = `Bearer ${token}`;
    }

    // The api-dev gateway rejects keyless requests; the key is shared through
    // the host's dev-key cookie, readable here because the iframe is same-origin.
    if (isFireflyDevKeyOrigin(url)) {
        const devKey = readFireflyDevKey();
        if (devKey) headers[FIREFLY_DEV_KEY_HEADER] = devKey;
    }

    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
    });

    if (!response.ok) {
        let errorMessage = `Firefly API request failed (${response.status}): ${path}`;

        try {
            const json = (await response.json()) as FireflyApiResponse<T>;
            if (Array.isArray(json.error) && json.error.length > 0) {
                errorMessage = json.error[0];
            }
        } catch {}

        throw new Error(errorMessage);
    }

    const json = (await response.json()) as FireflyApiResponse<T>;
    return resolveFireflyApiData(json, allowNullData);
}
