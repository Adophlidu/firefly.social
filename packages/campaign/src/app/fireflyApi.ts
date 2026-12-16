/** Mask-X / Firefly API envelope from TransformInterceptor. */
export interface FireflyApiResponse<T> {
    code: number;
    data?: T;
    error?: string[];
}

export type FireflyApiQuery = Record<string, string | number | boolean | undefined | null>;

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

/** Where requests get the session token: `FireflyAuthClient` on the web, the app bridge in the Firefly app. */
export interface CampaignTokenSource {
    getAccessToken(): Promise<string | null>;
    /** Called after a 401: a fresh token, or the same one when none is newer. */
    refresh(): Promise<string | null>;
}

export type RequestFireflyApi = <T>(path: string, options?: RequestFireflyApiOptions) => Promise<T>;

/** A Firefly API request that failed with an HTTP status; 401 means the session is gone even after a refresh. */
export class FireflyApiError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
        this.name = 'FireflyApiError';
    }
}

export function isUnauthorizedError(error: unknown) {
    return error instanceof FireflyApiError && error.status === 401;
}

function resolveFireflyApiData<T>(response: FireflyApiResponse<T>, allowNullData: boolean): T {
    if (response.error?.length) {
        throw new Error(response.error[0] ?? 'Unknown error');
    }
    if (response.data === undefined || (response.data === null && !allowNullData)) {
        throw new Error('Response data not found');
    }
    return response.data;
}

function buildFireflyUrl(apiUrl: string, path: string, query?: FireflyApiQuery): URL {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${apiUrl}${normalizedPath}`);

    if (query) {
        for (const [key, value] of Object.entries(query)) {
            if (value !== undefined && value !== null) {
                url.searchParams.set(key, String(value));
            }
        }
    }

    return url;
}

/**
 * Firefly API request with the `{ code, data, error }` unwrap. The dev-key header for api-dev is
 * added by `installFireflyDevKeyFetch` (see `createCampaignApp`). A 401 on an authenticated
 * request forces one token rotation and retries once.
 */
export function createRequestFireflyApi(getApiUrl: () => string, authClient: CampaignTokenSource): RequestFireflyApi {
    async function resolveToken(auth: boolean | 'optional', refresh: boolean): Promise<string | null> {
        if (!auth) return null;
        const read = refresh ? authClient.refresh() : authClient.getAccessToken();
        // A public request still goes out when the session cannot be read.
        const token = auth === 'optional' ? await read.catch(() => null) : await read;
        if (!token && auth !== 'optional') throw new FireflyApiError('Unauthorized', 401);
        return token;
    }

    async function send(url: URL, options: RequestFireflyApiOptions, token: string | null) {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        if (options.body !== undefined) headers['Content-Type'] = 'application/json';

        return fetch(url, {
            method: options.method ?? 'GET',
            headers,
            body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
            signal: options.signal,
        });
    }

    return async function requestFireflyApi<T>(path: string, options: RequestFireflyApiOptions = {}): Promise<T> {
        const { auth = true, allowNullData = false } = options;
        const url = buildFireflyUrl(getApiUrl(), path, options.query);

        const token = await resolveToken(auth, false);
        let response = await send(url, options, token);

        if (response.status === 401 && token) {
            const refreshed = await resolveToken(auth, true);
            if (refreshed && refreshed !== token) response = await send(url, options, refreshed);
        }

        if (!response.ok) {
            let errorMessage = `Firefly API request failed (${response.status}): ${path}`;

            try {
                const json = (await response.json()) as FireflyApiResponse<T>;
                if (Array.isArray(json.error) && json.error.length > 0) {
                    errorMessage = json.error[0];
                }
            } catch {}

            throw new FireflyApiError(errorMessage, response.status);
        }

        const json = (await response.json()) as FireflyApiResponse<T>;
        return resolveFireflyApiData(json, allowNullData);
    };
}
