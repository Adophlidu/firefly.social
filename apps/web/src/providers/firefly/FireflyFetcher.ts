import { UnauthorizedError } from '@dimensiondev/utils/error';

import type { NextFetchersOptions } from '#/helpers/fetch.js';
import { fetchJson } from '#/helpers/fetchJson.js';

export interface FireflyFetcher {
    fetch<T>(url: string, init?: RequestInit, options?: NextFetchersOptions & { withSession?: boolean }): Promise<T>;
}

/** Creates a per-request Firefly fetcher without mutating the browser/RSC singleton holder. */
export function createFireflyRequestFetcher(token?: string): FireflyFetcher {
    return {
        async fetch<T>(url: string, init?: RequestInit, options?: NextFetchersOptions & { withSession?: boolean }) {
            if (options?.withSession === true && !token) throw new UnauthorizedError('Unauthorized');

            const shouldAttachToken = !!token && options?.withSession !== false;
            const headers = new Headers(init?.headers);
            // The request closure is the only auth authority. Never inherit a
            // provider/global Authorization header into this request.
            headers.delete('Authorization');
            if (shouldAttachToken) headers.set('Authorization', `Bearer ${token}`);

            return fetchJson<T>(
                url,
                {
                    ...init,
                    headers: Object.fromEntries(headers),
                    ...(shouldAttachToken ? { cache: 'no-store' as const, next: undefined } : null),
                },
                options,
            );
        },
    };
}
