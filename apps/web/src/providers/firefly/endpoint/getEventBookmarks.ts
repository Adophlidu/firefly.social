import { BookmarkType, FireflyPlatform } from '@dimensiondev/enums';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { createIndicator, createNextIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { compact } from 'lodash-es';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { BookmarkResponse, PolymarketEventListData } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export interface GetEventBookmarksOptions {
    indicator?: PageIndicator;
    isResolved: boolean;
    locale: string;
}

export async function getEventBookmarks(
    options: GetEventBookmarksOptions,
): Promise<Pageable<PolymarketEventListData, PageIndicator>> {
    const { indicator, isResolved, locale } = options;

    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/bookmark/find', {
        post_type: BookmarkType.All,
        platforms: FireflyPlatform.BetsPMEvent,
        is_resolved: isResolved ? 'true' : 'false',
        locale,
        limit: 25,
        cursor: indicator?.id || undefined,
    });

    const response = await fireflySessionHolder.fetch<BookmarkResponse<PolymarketEventListData>>(url);
    const data = resolveFireflyResponseData(response);

    return createPageable(
        compact(
            data.list.map((x) => {
                const content = x.post_content;
                // Filter out empty objects or entries missing critical fields, matching
                // Android's mapNotNull + ?.toUi() which skips post_content that failed to resolve.
                if (!content?.id || !content.title) return undefined;
                return { ...content, has_bookmarked: true };
            }),
        ),
        createIndicator(indicator),
        data.cursor ? createNextIndicator(indicator, `${data.cursor}`) : undefined,
    );
}
