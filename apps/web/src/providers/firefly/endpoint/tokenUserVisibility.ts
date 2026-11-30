import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type {
    HiddenTokenListResponse,
    HiddenTokenSubmitItem,
    UnhideTokenSubmitItem,
} from '#/providers/types/TokenHolder.js';
import { settings } from '#/settings/index.js';

/** `POST /v1/token/user/hide` — hides the given tokens for the signed-in user. Returns `'success'` | `'failed'`. */
export async function hideTokens(items: HiddenTokenSubmitItem[]) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/token/user/hide');
    return fireflySessionHolder.withSession(async (session) => {
        if (!session) return null;

        const response = await fireflySessionHolder.fetch<Response<string>>(url, {
            method: 'POST',
            body: JSON.stringify({ items }),
        });
        return resolveFireflyResponseData(response);
    });
}

/** `POST /v1/token/user/unhide` — unhides the given tokens for the signed-in user. Returns `'success'` | `'failed'`. */
export async function unhideTokens(items: UnhideTokenSubmitItem[]) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/token/user/unhide');
    return fireflySessionHolder.withSession(async (session) => {
        if (!session) return null;

        const response = await fireflySessionHolder.fetch<Response<string>>(url, {
            method: 'POST',
            body: JSON.stringify({ items }),
        });
        return resolveFireflyResponseData(response);
    });
}

/**
 * One page of `GET /v1/token/user/hide/list`. `cursor` is the next page number
 * (string) or `null` on the last page.
 */
async function getHiddenTokenPage(size: number, cursor?: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/token/user/hide/list', {
        size,
        cursor: cursor && cursor !== '0' ? cursor : undefined,
    });
    return fireflySessionHolder.withSession(async (session) => {
        if (!session) return null;

        const response = await fireflySessionHolder.fetch<Response<HiddenTokenListResponse>>(url);
        return resolveFireflyResponseData(response);
    });
}

/**
 * Full hidden-token list, following the page cursor until it is exhausted.
 * Hard-capped to guard against a cursor loop that never terminates. Fetch
 * failures degrade to an empty list (nothing hidden) but are reported.
 */
export async function getHiddenTokens() {
    // React Query rejects an undefined result, so a swallowed failure must still yield a list.
    const list = await runInSafeAsync(
        async () => {
            const maxPages = 50;
            const pageSize = 100;
            let cursor: string | undefined;
            let list: HiddenTokenListResponse['list'] = [];

            for (let page = 0; page < maxPages; page += 1) {
                const data = await getHiddenTokenPage(pageSize, cursor);
                if (!data) break;
                list = list.concat(data.list);
                if (!data.cursor || data.cursor === '0') break;
                cursor = data.cursor;
            }

            return list;
        },
        {
            onError: (error) =>
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'getHiddenTokens',
                    op: 'hide/list pagination',
                }),
        },
    );
    return list ?? [];
}
