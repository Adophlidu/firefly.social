import { FIREFLY_API_URL } from '#/constants/index.js';
import { getFireflyToken } from '#/helpers/getFireflyToken.js';
import type { FireflyApiResponse } from '#/types/fireflyApi.js';

export function resolveFireflyApiData<T>(response: FireflyApiResponse<T>): T {
    if (response.error?.length) {
        throw new Error(response.error[0] ?? 'Unknown error');
    }
    if (response.data === undefined || response.data === null) {
        throw new Error('Response data not found');
    }
    return response.data;
}

export type FireflyApiQuery = Record<string, string | number | boolean | undefined | null>;

export interface RequestFireflyApiOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    query?: FireflyApiQuery;
    body?: unknown;
    /** Attach Authorization Bearer token. Default true. */
    auth?: boolean;
    signal?: AbortSignal;
}

function buildFireflyUrl(path: string, query?: FireflyApiQuery): URL {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${FIREFLY_API_URL}${normalizedPath}`);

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
    const { method = 'GET', query, body, auth = true, signal } = options;
    const headers: Record<string, string> = {};

    if (auth) {
        const token = await getFireflyToken();
        headers.Authorization = `Bearer ${token}`;
    }

    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(buildFireflyUrl(path, query), {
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
    return resolveFireflyApiData(json);
}
