import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { parseJson } from '@dimensiondev/utils/parseJson';

import { isRenderableTransactionsItem } from '#/helpers/isRenderableTransactionsItem.js';
import type { TransactionsItem } from '#/providers/types/Firefly.js';

/**
 * Swap and Perps paginate independently at different paces, so a naive sort of
 * everything fetched so far shifts items around once the lagging source's next
 * page lands newer items in between them. An item is safe to show only once every
 * still-active source has fetched past its timestamp; the boundary is the oldest
 * fetched timestamp among active sources that have returned anything yet.
 *
 * @param isRenderable replaces the feed-surface check for a list that renders swaps differently
 */
export function mergeSortedTransactionsPages(
    pages: Array<Pageable<TransactionsItem, PageIndicator>>,
    isRenderable: (item: TransactionsItem) => boolean = isRenderableTransactionsItem,
) {
    const items = pages.flatMap((page) => page.data).filter(isRenderable);

    const activeSources = new Set(
        Object.keys(parseJson<Record<string, unknown>>(pages.at(-1)?.nextIndicator?.id) ?? {}),
    );

    let horizon = -Infinity;
    if (activeSources.size > 0) {
        const oldestFetchedBySource = new Map<string, number>();
        for (const item of items) {
            if (!activeSources.has(item.source)) continue;
            const oldest = oldestFetchedBySource.get(item.source);
            if (oldest === undefined || item.timestamp < oldest) oldestFetchedBySource.set(item.source, item.timestamp);
        }

        for (const oldest of oldestFetchedBySource.values()) {
            if (oldest > horizon) horizon = oldest;
        }
    }

    return items.filter((item) => item.timestamp >= horizon).sort((a, b) => b.timestamp - a.timestamp);
}
