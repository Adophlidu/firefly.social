import { FireflyApiError } from '#/error.js';

/** The `{ code, data, error }` envelope the Firefly REST API wraps every payload in. */
export interface FireflyResponse<T> {
    code?: number;
    data?: T;
    error?: string[] | string;
}

/** Unwraps a Firefly envelope, throwing a `FireflyApiError` that carries the backend `code` on failure. */
export function resolveFireflyResponseData<T>({ data, error, code }: FireflyResponse<T>, fallback?: string): T {
    if (error) {
        const message = Array.isArray(error) ? error[0] : typeof error === 'string' ? error : undefined;
        throw new FireflyApiError(message || fallback || 'Unknown error', code);
    }
    return data as T;
}
