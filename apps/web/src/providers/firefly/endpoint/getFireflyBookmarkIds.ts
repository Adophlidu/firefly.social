import type { FireflyPlatform } from '@dimensiondev/enums';
import { BookmarkType } from '@dimensiondev/enums';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { GetBookmarksResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getFireflyBookmarksByIds(platform: FireflyPlatform, ids: string[], postType = BookmarkType.All) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/bookmark/query/ids');
    const response = await fireflySessionHolder.fetch<GetBookmarksResponse>(url, {
        method: 'POST',
        body: JSON.stringify({
            post_ids: ids,
            platform,
            post_type: postType,
        }),
    });
    const data = resolveFireflyResponseData(response);
    return data.list;
}
