'use client';

import { Source } from '@dimensiondev/enums';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import type { NoResultsFallbackSize } from '@dimensiondev/ui/NoResultsFallback';
import { memo, type ReactNode, useMemo } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { ListInPage } from '#/components/ListInPage.js';
import { LoadMoreFallback } from '#/components/LoadMoreFallback.js';
import { PlainCommentCell } from '#/components/Posts/PlainCommentCell.js';
import type { TakesNarrowing } from '#/components/Takes/hooks/useFilteredTakes.js';
import { useTakes, type UseTakesOptions } from '#/components/Takes/hooks/useTakes.js';
import { TAKE_REPLY_COMPOSE_OPTIONS } from '#/components/Takes/takeActions.js';
import { TakeCell } from '#/components/Takes/TakeCell.js';
import { TakeReplies } from '#/components/Takes/TakeReplies.js';
import { getTakeListItemContext, type TakeListItem } from '#/helpers/takes/take.js';
import type { TakeBadgeTarget } from '#/helpers/takes/takeBadges.js';
import { resolvePageBadgeTarget } from '#/helpers/takes/takesFilter.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';

/**
 * What a Takes surface adds to the list (see `TakesSurface`). Its `target` is
 * also the badge target of plain comments and their replies: they show the
 * post's snapshot about it (`TakeSnapshotBadge`). Takes and their replies render
 * the live `TakeAuthorBadge` instead.
 */
export type TakesListSurface = TakesNarrowing;

export interface TakesListProps extends Pick<UseTakesOptions, 'queryKey' | 'query' | 'viewerScoped'> {
    listKey: string;
    emptyMessage: ReactNode;
    /** The reply-compose payload of every row; a surface carries the replier's own position. */
    replyComposeOptions?: CommentComposeOptions;
    /**
     * Set on a Takes surface: posts that are not Takes list as plain comments,
     * every row shows its replies, Takes about the page's own target drop their
     * card, and the list suspends on its first page. Left out on the feeds (Home,
     * profile): Takes only, replies stay on the post page.
     */
    surface?: TakesListSurface;
    /** A failed fetch renders the empty message instead of the load-error fallback. */
    emptyOnError?: boolean;
    /**
     * Empty-state size of a feed (a surface is always `md`): `md` under a profile tab strip, to
     * match its sibling tabs; left out (`lg`) on full-page feeds such as Following.
     */
    emptySize?: NoResultsFallbackSize;
    /** Optional scrollable container for panels that scroll independently of the window. */
    scrollParent?: HTMLElement | null;
}

function renderItem(
    item: TakeListItem,
    replyComposeOptions: CommentComposeOptions,
    surface: TakesListSurface | undefined,
    badgeTarget: TakeBadgeTarget | null,
) {
    const { post } = item;
    const context = getTakeListItemContext(item);
    const footer = surface ? <TakeReplies post={post} badgeTarget={badgeTarget} takeContext={context} /> : undefined;

    if (context) {
        return (
            <TakeCell
                key={post.postId}
                post={post}
                context={context}
                target={surface?.target}
                replyComposeOptions={replyComposeOptions}
                footer={footer}
            />
        );
    }
    // Only a surface keeps plain comments (`useTakes` `withComments`).
    if (!surface) return null;
    return (
        <PlainCommentCell
            key={post.postId}
            post={post}
            badgeTarget={badgeTarget}
            // Thread the replier's own position onto replies opened
            // from this top-level comment so the reply renders a pill too.
            replyComposeOptions={replyComposeOptions}
            footer={footer}
        />
    );
}

/**
 * Every Takes list, newest first: Home "For you" and "Following", the Firefly
 * profile, and (inside `TakesSurface`) the prediction event, perps and token tabs.
 */
export const TakesList = memo(function TakesList({
    queryKey,
    query,
    viewerScoped,
    listKey,
    emptyMessage,
    replyComposeOptions = TAKE_REPLY_COMPOSE_OPTIONS,
    surface,
    emptyOnError = false,
    emptySize,
    scrollParent,
}: TakesListProps) {
    const badgeTarget = useMemo(() => resolvePageBadgeTarget(surface?.target), [surface?.target]);
    const queryResult = useTakes({
        queryKey,
        query,
        viewerScoped,
        withComments: !!surface,
        suspense: !!surface,
        narrowing: surface,
    });

    return (
        <ListInPage
            source={Source.Lens}
            queryResult={emptyOnError ? { ...queryResult, isError: false } : queryResult}
            // A Takes feed (Home, profile) first loads behind the same spinner as the other Home
            // tabs, not ListInPage's post-shaped skeleton. Surfaces suspend before this renders.
            loadingFallback={<FeedLoadingIndicator />}
            VirtualListProps={{
                listKey,
                ...(scrollParent
                    ? { customScrollParent: scrollParent, useWindowScroll: false }
                    : { useWindowScroll: true }),
                computeItemKey: (index, item) => `${item.post.postId}-${index}`,
                itemContent: (index, item) => renderItem(item, replyComposeOptions, surface, badgeTarget),
            }}
            NoResultsFallbackProps={
                surface
                    ? { size: 'md', icon: <MailIcon />, message: emptyMessage }
                    : { size: emptySize, message: emptyMessage }
            }
            // The list drops posts on the client (comments on a feed, the surface filter), so a
            // loaded page can show nothing.
            loadMoreFallback={<LoadMoreFallback fetchNextPage={queryResult.fetchNextPage} />}
        />
    );
});
