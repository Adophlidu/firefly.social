import { Source } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

import { getArticleItemContent } from '#/components/VirtualList/getArticleItemContent.js';
import { getSnapshotItemContent } from '#/components/VirtualList/getSnapshotItemContent.js';
import type { ActivitiesItem } from '#/providers/types/Firefly.js';

export function getActivitiesItemContent(index: number, data: ActivitiesItem) {
    switch (data.source) {
        case Source.Article:
            return getArticleItemContent(index, data.data);
        case Source.DAOs:
            return getSnapshotItemContent(index, data.data);
        default:
            safeUnreachable(data);
            return null;
    }
}
