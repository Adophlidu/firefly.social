import type { ArticlePlatform } from '@dimensiondev/enums';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { CollectArticleResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function freeCollectArticle(
    articleId: string,
    address: string,
    type: ArticlePlatform,
): Promise<Exclude<CollectArticleResponse['data'], undefined>> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/wallet_transaction/mint/article');
    const response = await fireflySessionHolder.fetch<CollectArticleResponse>(url, {
        method: 'POST',
        body: JSON.stringify({
            articleType: type,
            walletAddress: address,
            originalId: articleId,
        }),
    });

    const data = resolveFireflyResponseData(response);
    if (!data.status) throw new Error(data.errormessage || 'Failed to collect article');

    return data;
}
