import { FIREFLY_ROOT_URL, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import { type ArticleCardData, type ArticleCardTarget, parseArticleDetail } from '#/articleCardData.js';

/** Fetch the compact article card data from Firefly's public article API. */
export async function fetchArticleCard(
    target: ArticleCardTarget,
    signal?: AbortSignal,
): Promise<ArticleCardData | null> {
    const url = new URL('/v1/article/contents_by_ids', FIREFLY_ROOT_URL);
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ids: [target.id] }),
        signal,
    });
    if (!response.ok) throw new Error(`Article request failed (${response.status})`);
    return parseArticleDetail(await response.json(), target.id, SITE_URL_OFFICIAL);
}
