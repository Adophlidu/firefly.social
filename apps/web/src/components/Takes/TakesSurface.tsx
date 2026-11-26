'use client';

import { ScrollListKey } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useCallback, useMemo } from 'react';

import { TakesList, type TakesListSurface } from '#/components/Takes/TakesList.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import type { Ltp1TagsFilter } from '#/helpers/ltp1/queries.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';
import type { TakeListItem, TakeTarget } from '#/helpers/takes/take.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { TakesFilterSurface } from '#/store/useTakesFilterStore.js';
import type { SportTeam } from '#/types/prediction.js';

export interface TakesSurfaceProps {
    /** Lens tag filter for the surface (`helpers/ltp1/queries.ts`). */
    queryFilter: Ltp1TagsFilter;
    /**
     * Scope discriminator for the infinite-query key and the scroll-list key —
     * the query key comes from `takeQueryKeys.surface`, under the prefix
     * crossPost invalidates after a publish, so every surface refreshes.
     */
    queryScopeKey: string;
    /** Opens the surface's comment compose (always publishes via the Firefly Lens account). */
    openCompose: () => void;
    /**
     * Position pill for each plain (non-Take) comment cell and its replies.
     * Takes and their replies render the live `TakeAuthorBadge` instead.
     */
    renderBadge: (post: Post) => ReactNode;
    /** The page's own market / token: Takes about it render without their card. */
    target?: TakeTarget;
    /** Drops matched posts the page does not list (see `useFilteredTakes`). */
    acceptItem?: (item: TakeListItem) => boolean;
    /** Reply-compose payload carrying the replier's own position (surface-specific). */
    replyComposeOptions: () => CommentComposeOptions;
    /** Optional sport teams [home (index 0), away (index 1)] forwarded to badges (Polymarket only). */
    teams?: [SportTeam?, SportTeam?];
    /** The page whose tab-row funnel filters this list (`TakesFilterButton`). */
    filterSurface?: TakesFilterSurface;
}

/**
 * The Takes tab body shared by every Takes surface: a "Share your take"
 * entry above the surface flavour of `TakesList` (Take cells, plain cells for
 * legacy comments, one level of collapsed replies, the tab filter). Polymarket
 * events, perps and token pages each wrap it with their own tag filter, badge,
 * and compose payload; publishing always goes through
 * the internal Firefly Lens account (see `openTakeCompose` / `crossPost`).
 */
export const TakesSurface = memo(function TakesSurface({
    queryFilter,
    queryScopeKey,
    openCompose,
    renderBadge,
    replyComposeOptions,
    teams,
    target,
    acceptItem,
    filterSurface,
}: TakesSurfaceProps) {
    const isLogin = useIsLoginFirefly();
    // Takes publish through the Firefly Lens account, so signed-out users sign in first, as with `TakeButton`.
    const handleCompose = useCallback(() => {
        if (!isLogin) {
            openLoginModalWithGuard();
            return;
        }
        openCompose();
    }, [isLogin, openCompose]);

    const query = useMemo(() => ({ kind: 'surface', tags: queryFilter }) as const, [queryFilter]);
    const surface = useMemo<TakesListSurface>(
        () => ({ surface: filterSurface, scopeKey: queryScopeKey, target, acceptItem, renderBadge, teams }),
        [filterSurface, queryScopeKey, target, acceptItem, renderBadge, teams],
    );

    return (
        <div className="px-4 pt-4">
            <ClickableButton
                className="mb-3 flex h-10 w-full items-center rounded-full border border-line bg-primaryBottom px-4 text-left text-medium text-second"
                onClick={handleCompose}
            >
                <Trans>Share your take…</Trans>
            </ClickableButton>

            <TakesList
                queryKey={takeQueryKeys.surface(queryScopeKey)}
                query={query}
                listKey={`${ScrollListKey.Takes}:surface:${queryScopeKey}`}
                emptyMessage={<Trans>Be the first to share your take!</Trans>}
                replyComposeOptions={replyComposeOptions()}
                surface={surface}
            />
        </div>
    );
});
