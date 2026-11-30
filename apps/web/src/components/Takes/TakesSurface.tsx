'use client';

import { ScrollListKey } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { InlineCompose } from '#/components/Compose/InlineCompose.js';
import { TakesList, type TakesListSurface } from '#/components/Takes/TakesList.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import type { Ltp1TagsFilter } from '#/helpers/ltp1/queries.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';
import type { TakeListItem, TakeTarget } from '#/helpers/takes/take.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';
import type { TakesFilterSurface } from '#/store/useTakesFilterStore.js';

export interface TakesSurfaceProps {
    /** Lens tag filter for the surface (`helpers/ltp1/queries.ts`). */
    queryFilter: Ltp1TagsFilter;
    /**
     * Scope discriminator for the infinite-query key and the scroll-list key —
     * the query key comes from `takeQueryKeys.surface`, under the prefix
     * crossPost invalidates after a publish, so every surface refreshes.
     */
    queryScopeKey: string;
    /**
     * The surface's Take compose payload (always publishes via the Firefly Lens
     * account), resolved when the inline composer is activated; null cancels.
     */
    resolveComposeProps: () => ComposeModalOpenProps | null | Promise<ComposeModalOpenProps | null>;
    /**
     * The page's own market / token: Takes about it render without their card,
     * and plain comments and their replies show only a snapshot about it.
     */
    target?: TakeTarget;
    /** Drops matched posts the page does not list (see `useFilteredTakes`). */
    acceptItem?: (item: TakeListItem) => boolean;
    /** Reply-compose payload carrying the replier's own position (surface-specific). */
    replyComposeOptions: CommentComposeOptions;
    /** The page whose tab-row funnel filters this list (`TakesFilterButton`). */
    filterSurface?: TakesFilterSurface;
}

/**
 * The Takes tab body shared by every Takes surface: an inline "Share your
 * take" composer above the surface flavour of `TakesList` (Take cells, plain cells for
 * legacy comments, one level of collapsed replies, the tab filter). Polymarket
 * events, perps and token pages each wrap it with their own tag filter, target
 * and compose payload; publishing always goes through
 * the internal Firefly Lens account (see `buildTakeComposeProps` / `crossPost`).
 */
export const TakesSurface = memo(function TakesSurface({
    queryFilter,
    queryScopeKey,
    resolveComposeProps,
    replyComposeOptions,
    target,
    acceptItem,
    filterSurface,
}: TakesSurfaceProps) {
    const isLogin = useIsLoginFirefly();

    const query = useMemo(() => ({ kind: 'surface', tags: queryFilter }) as const, [queryFilter]);
    const surface = useMemo<TakesListSurface>(
        () => ({ surface: filterSurface, scopeKey: queryScopeKey, target, acceptItem }),
        [filterSurface, queryScopeKey, target, acceptItem],
    );
    const queryKey = useMemo(() => takeQueryKeys.surface(queryScopeKey), [queryScopeKey]);
    const emptyMessage = useMemo(() => <Trans>No Takes yet</Trans>, []);

    return (
        <div>
            {/* Takes publish through the Firefly Lens account, so signed-out users sign in first, as with `TakeButton`. */}
            <InlineCompose
                isLogin={isLogin}
                onRequireLogin={openLoginModalWithGuard}
                resolveOpenProps={resolveComposeProps}
                placeholder={<Trans>Share your take…</Trans>}
            />

            <div className="px-4 pt-4">
                <TakesList
                    queryKey={queryKey}
                    query={query}
                    listKey={`${ScrollListKey.Takes}:surface:${queryScopeKey}`}
                    emptyMessage={emptyMessage}
                    replyComposeOptions={replyComposeOptions}
                    surface={surface}
                />
            </div>
        </div>
    );
});
