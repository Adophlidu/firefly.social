import { FIREFLY_NITTER_URL } from '@dimensiondev/constants/static';
import { Source } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { NotFoundError } from '@dimensiondev/utils/error';
import urlcat from 'urlcat';

import { AccountSuspendedError, NitterError } from '#/constants/error.js';
import { DedupPromise } from '#/decorators/DedupPromise.js';
import { LimitConcurrency } from '#/decorators/LimitConcurrency.js';
import { MemoizePromise } from '#/decorators/MemoizePromise.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import type {
    GetProfileResponse,
    GetTweetStatusResponse,
    GetUserTimelineResponse,
    Response,
    SearchResponse,
    UserTimelineTab,
} from '#/providers/types/Nitter.js';

function resolveNitterJsonResponse<T>(url: string, { data, error }: Response<T>): T {
    if (error) throw new NitterError(url, error);
    return data as T;
}

function withCacheBust(url: string): string {
    const parsed = new URL(url);
    parsed.searchParams.set('_', String(Date.now()));
    return parsed.toString();
}

async function fetchNitterJsonWithNotFoundRetry<T extends Response<unknown>>(
    url: string,
    revalidate: number,
): Promise<T> {
    const response = await fetchJson<T>(
        url,
        {
            next: {
                revalidate,
            },
        },
        { noStrictOK: true },
    );
    if (response.error_type !== 'not_found') return response;

    // Cloudflare caches transient Nitter 404s for 4 hours (max-age=14400);
    // retry once with a fresh query param to bypass a poisoned edge entry.
    return fetchJson<T>(withCacheBust(url), undefined, { noStrictOK: true });
}

@LimitConcurrency(2, {
    disabled: () => !bom?.window,
    priority: ['getUserTimelineByHandle', 'search', 'getTweetStatus'],
})
class NitterAPI {
    @MemoizePromise((name, id, options) => `${name}-${id}-${options?.cursor}`)
    async getTweetStatus(
        name: string,
        id: string,
        options?: {
            cursor?: string;
        },
    ) {
        const url = urlcat(FIREFLY_NITTER_URL, '/api/:name/status/:id', {
            name,
            id,
            cursor: options?.cursor,
        });
        const response = await fetchJson<GetTweetStatusResponse>(
            url,
            {
                next: {
                    revalidate: 5,
                },
            },
            { noStrictOK: true },
        );

        if (response.error_type === 'not_found') {
            throw new NotFoundError(`The tweet not found with id: ${id}`);
        }

        return resolveNitterJsonResponse(url, response);
    }

    @MemoizePromise((handle) => handle.toLowerCase())
    async getProfileByHandle(handle: string): Promise<Exclude<GetProfileResponse['data'], undefined>> {
        // Normalize case-insensitive X handles so differently-cased callers share one fetch.
        const normalizedHandle = handle.toLowerCase();
        const url = urlcat(FIREFLY_NITTER_URL, '/api/:handle/profile', {
            handle: normalizedHandle,
        });
        const response = await fetchNitterJsonWithNotFoundRetry<GetProfileResponse>(url, 5);

        if (response.error_type === 'not_found') {
            throw new NotFoundError(`The twitter profile not found with handle: ${normalizedHandle}`);
        }

        const data = resolveNitterJsonResponse(url, response);
        if (data.user.suspended) throw new AccountSuspendedError(normalizedHandle, Source.Twitter);
        return data;
    }

    // Share one fetch between the timeline and pinned-post queries on mount.
    // Normalize the key: lowercase handle, empty cursor as none.
    @DedupPromise((handle, options) => `${handle.toLowerCase()}-${options?.tab ?? ''}-${options?.cursor || ''}`)
    async getUserTimelineByHandle(
        handle: string,
        options?: {
            tab?: UserTimelineTab;
            cursor?: string;
        },
    ) {
        const normalizedHandle = handle.toLowerCase();
        const cursor = options?.cursor || undefined;
        const url = options?.tab
            ? urlcat(FIREFLY_NITTER_URL, '/api/:handle/:tab', {
                  handle: normalizedHandle,
                  tab: options.tab,
                  cursor,
              })
            : urlcat(FIREFLY_NITTER_URL, '/api/:handle', {
                  handle: normalizedHandle,
                  cursor,
              });

        const response = await fetchNitterJsonWithNotFoundRetry<GetUserTimelineResponse>(url, 1);

        // A user nitter/X can't resolve has no posts. Return an empty timeline
        // instead of throwing, so missing-user views render cleanly (the profile
        // header already reflects the not-found/suspended state). Returning empty
        // avoids NotFoundError retries/tracker noise and matches the list callers'
        // degradation to EMPTY_LIST.
        if (response.error_type === 'not_found') {
            return {
                pagination: { beginning: true, top: '', bottom: '' },
                timeline: [],
            };
        }

        return resolveNitterJsonResponse(url, response);
    }

    @MemoizePromise((query, options) => `${query}-${options?.cursor}`)
    async search(
        query: string,
        options?: {
            cursor?: string;
            type?: 'users';
        },
    ) {
        const url = urlcat(FIREFLY_NITTER_URL, `/api/search`, {
            q: query,
            cursor: options?.cursor,
            f: options?.type,
        });
        const response = await fetchJson<SearchResponse>(url, {
            next: {
                revalidate: 1,
            },
        });
        return resolveNitterJsonResponse(url, response);
    }
}

export const NitterAPIProvider = new NitterAPI();
