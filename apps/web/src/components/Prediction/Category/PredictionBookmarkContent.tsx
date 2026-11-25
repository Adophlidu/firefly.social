'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { useLocalStorage } from '@dimensiondev/hooks/useLocalStorage';
import { CheckSquareIcon } from '@dimensiondev/icons/CheckSquareIcon';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';
import { memo, useCallback } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { PredictionPolymarketListItem } from '#/components/Prediction/PredictionPolymarketListItem.js';
import { useFireflyAccountId } from '#/hooks/useFireflyAccountId.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getEventBookmarks } from '#/providers/firefly/endpoint/getEventBookmarks.js';
import type { PolymarketEventListData } from '#/providers/types/Firefly.js';

const SHOW_RESOLVED_STORAGE_KEY = 'polymarket_bookmark_show_resolved';

function getEventCardContent(index: number, event: PolymarketEventListData, onClick?: () => void) {
    return (
        <div className="pb-3">
            <PredictionPolymarketListItem
                data={event}
                liveMarketPrices={{}}
                key={`${event.slug}-${index}`}
                onLinkClick={onClick}
                // Bookmarks deliberately keep every pinned window, so keep the raw title with its
                // specific time range instead of the collapsed `{ticker} Up or Down {period}` (FW-8060).
                collapsedTitle={false}
            />
        </div>
    );
}

export const PredictionBookmarkContent = memo(function PredictionBookmarkContent() {
    const fireflyAccountId = useFireflyAccountId();
    const locale = useLocale();
    const [showResolved, setShowResolved] = useLocalStorage(SHOW_RESOLVED_STORAGE_KEY, true);

    const query = useSuspenseInfiniteQuery({
        queryKey: ['bookmarks', 'events', showResolved, fireflyAccountId, locale],
        queryFn: async ({ pageParam }) => {
            if (!fireflyAccountId) return createPageable([], createIndicator(undefined, pageParam));
            return getEventBookmarks({
                indicator: createIndicator(undefined, pageParam),
                isResolved: showResolved,
                locale,
            });
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select: (data) => compact(data.pages.flatMap((x) => x?.data)),
    });

    const handleToggleResolved = useCallback(() => {
        setShowResolved((prev) => !prev);
    }, [setShowResolved]);

    return (
        <div className="px-4 pb-8">
            <div className="flex justify-end">
                <button
                    type="button"
                    role="checkbox"
                    aria-checked={showResolved}
                    onClick={handleToggleResolved}
                    className="flex h-10 items-center gap-1.5 text-left"
                >
                    {showResolved ? (
                        <CheckSquareIcon
                            variant="filled"
                            width={16}
                            height={16}
                            viewBox="0 0 24 24"
                            className="size-4 shrink-0 text-highlight"
                        />
                    ) : (
                        <span
                            aria-hidden
                            className="size-4 shrink-0 rounded-[3px] border-[1.5px] border-thirdMain bg-transparent"
                        />
                    )}
                    <span className="text-sm font-medium text-main">
                        <Trans>Show Resolved</Trans>
                    </span>
                </button>
            </div>
            <ListInPage
                source={Source.Prediction}
                loginRequired
                key="bookmark-events"
                queryResult={query}
                NoResultsFallbackProps={{ message: <Trans>No bookmarked predictions yet</Trans> }}
                VirtualListProps={{
                    listKey: `${ScrollListKey.Bookmark}:events`,
                    computeItemKey: (index, item) => `${item.slug}-${index}`,
                    itemContent: (index, item) => getEventCardContent(index, item),
                }}
            />
        </div>
    );
});
