'use client';

import { ScrollListKey } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { InlineCompose } from '#/components/Compose/InlineCompose.js';
import { TakeAccountGate } from '#/components/Takes/TakeAccountGate.js';
import { TakesList, type TakesListSurface } from '#/components/Takes/TakesList.js';
import styles from '#/components/Takes/TakesSurface.module.css';
import type { Ltp1TagsFilter } from '#/helpers/ltp1/queries.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';
import type { TakeListItem, TakeTarget } from '#/helpers/takes/take.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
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
     * The surface's Take compose payload (publishes via the Firefly Lens account
     * by default); memoize it. Null leaves the composer out.
     */
    composeProps: ComposeModalOpenProps | null;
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
    /** Called after a Take is published from the inline composer. */
    onSent?: () => void;
    /** Optional scrollable container for panels that scroll independently of the window. */
    scrollParent?: HTMLElement | null;
    /**
     * `compact` is for a narrow side panel: small avatars on the name row, text and cards
     * from the cell's start edge, and a composer that folds to one line until it is used.
     */
    density?: 'default' | 'compact';
}

/**
 * The Takes tab body shared by every Takes surface: an inline "Share your
 * take" composer above the surface flavour of `TakesList` (Take cells, plain cells for
 * legacy comments, one level of collapsed replies, the tab filter). Polymarket
 * events, perps and token pages each wrap it with their own tag filter, target
 * and compose payload; publishing goes through the Firefly Lens account, or the
 * user's own Lens account when picked or when there is no Firefly one
 * (`readTakeUsesOwnLens`, `crossPost`).
 */
export const TakesSurface = memo(function TakesSurface({
    queryFilter,
    queryScopeKey,
    composeProps,
    replyComposeOptions,
    target,
    acceptItem,
    filterSurface,
    onSent,
    scrollParent,
    density = 'default',
}: TakesSurfaceProps) {
    const query = useMemo(() => ({ kind: 'surface', tags: queryFilter }) as const, [queryFilter]);
    const surface = useMemo<TakesListSurface>(
        () => ({ surface: filterSurface, scopeKey: queryScopeKey, target, acceptItem }),
        [filterSurface, queryScopeKey, target, acceptItem],
    );
    const queryKey = useMemo(() => takeQueryKeys.surface(queryScopeKey), [queryScopeKey]);
    const emptyMessage = useMemo(() => <Trans>No Takes yet</Trans>, []);

    return (
        <div className={density === 'compact' ? styles.compact : undefined}>
            {/* A Take needs a Lens account to publish from: the Firefly Lens account or the user's own. */}
            {composeProps ? (
                <TakeAccountGate>
                    <InlineCompose
                        isLogin
                        openProps={composeProps}
                        placeholder={<Trans>Share your take…</Trans>}
                        onSent={onSent}
                    />
                </TakeAccountGate>
            ) : null}

            <TakesList
                queryKey={queryKey}
                query={query}
                listKey={`${ScrollListKey.Takes}:surface:${queryScopeKey}`}
                emptyMessage={emptyMessage}
                replyComposeOptions={replyComposeOptions}
                surface={surface}
                scrollParent={scrollParent}
            />
        </div>
    );
});
