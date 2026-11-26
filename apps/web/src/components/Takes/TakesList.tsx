'use client';

import { Source } from '@dimensiondev/enums';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { memo, type ReactNode } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { LoadMoreFallback } from '#/components/LoadMoreFallback.js';
import { PlainCommentCell } from '#/components/Posts/PlainCommentCell.js';
import type { TakesNarrowing } from '#/components/Takes/hooks/useFilteredTakes.js';
import { useTakes, type UseTakesOptions } from '#/components/Takes/hooks/useTakes.js';
import { TAKE_REPLY_COMPOSE_OPTIONS } from '#/components/Takes/takeActions.js';
import { TakeCell } from '#/components/Takes/TakeCell.js';
import { TakeReplies } from '#/components/Takes/TakeReplies.js';
import { getTakeListItemContext, type TakeListItem } from '#/helpers/takes/take.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { SportTeam } from '#/types/prediction.js';

/** What a Takes surface adds to the list (see `TakesSurface`). */
export interface TakesListSurface extends TakesNarrowing {
    /**
     * Position pill for each plain comment cell and its replies. Takes and their
     * replies render the live `TakeAuthorBadge` instead.
     */
    renderBadge: (post: Post) => ReactNode;
    /** Optional sport teams [home (index 0), away (index 1)] forwarded to badges (Polymarket only). */
    teams?: [SportTeam?, SportTeam?];
}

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
}

function renderItem(
    index: number,
    item: TakeListItem,
    listKey: string,
    replyComposeOptions: CommentComposeOptions,
    surface: TakesListSurface | undefined,
) {
    const { post } = item;
    const context = getTakeListItemContext(item);
    const footer = surface ? (
        <TakeReplies post={post} teams={surface.teams} renderBadge={surface.renderBadge} takeContext={context} />
    ) : undefined;

    if (context) {
        return (
            <TakeCell
                key={post.postId}
                post={post}
                context={context}
                target={surface?.target}
                listKey={listKey}
                index={index}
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
            teams={surface.teams}
            listKey={listKey}
            index={index}
            badge={surface.renderBadge(post)}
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
}: TakesListProps) {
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
            queryResult={queryResult}
            VirtualListProps={{
                listKey,
                useWindowScroll: true,
                computeItemKey: (index, item) => `${item.post.postId}-${index}`,
                itemContent: (index, item) => renderItem(index, item, listKey, replyComposeOptions, surface),
            }}
            NoResultsFallbackProps={
                surface ? { size: 'md', icon: <MailIcon />, message: emptyMessage } : { message: emptyMessage }
            }
            // The list drops posts on the client (comments on a feed, the surface filter), so a
            // loaded page can show nothing.
            loadMoreFallback={<LoadMoreFallback fetchNextPage={queryResult.fetchNextPage} />}
        />
    );
});
