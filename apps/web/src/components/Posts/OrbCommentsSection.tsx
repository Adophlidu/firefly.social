'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { memo, type ReactNode, useCallback } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { LoadMoreFallback } from '#/components/LoadMoreFallback.js';
import { OrbCommentCell } from '#/components/Posts/OrbCommentCell.js';
import { OrbReplies } from '#/components/Posts/OrbReplies.js';
import { useFilteredTakes } from '#/components/Takes/hooks/useFilteredTakes.js';
import { TakeCell } from '#/components/Takes/TakeCell.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import type { Ltp1Context } from '#/helpers/ltp1Contexts.js';
import type { Ltp1TagsFilter } from '#/helpers/ltp1Queries.js';
import { readTakeContext, type TakeTarget } from '#/helpers/ltp1Takes.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getLensPostsByLpt1Tags } from '#/providers/lens/getLensPostsByLpt1Tags.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { TakesFilterSurface } from '#/store/useTakesFilterStore.js';
import type { SportTeam } from '#/types/prediction.js';

export interface OrbCommentsSectionProps {
    /** Lens tag filter for the surface (`helpers/ltp1Queries.ts`). */
    queryFilter: Ltp1TagsFilter;
    /**
     * Scope discriminator for the infinite-query key and the scroll-list key —
     * the query key stays prefixed `['posts', Source.Lens, 'orb-comments', …]`
     * so crossPost's prefix invalidation keeps refreshing every surface.
     */
    queryScopeKey: string;
    /** Opens the surface's comment compose (always publishes via the Firefly Lens account). */
    openCompose: () => void;
    /**
     * Position pill for each legacy (non-Take) comment cell and its replies.
     * Takes and their replies render the live `TakeAuthorBadge` instead.
     */
    renderBadge: (post: Post) => ReactNode;
    /** The page's own market / token: Takes about it render without their card. */
    target?: TakeTarget;
    /** Drops matched posts the page does not list (see `useFilteredTakes`). */
    acceptPost?: (post: Post, context: Ltp1Context | null) => boolean;
    /** Reply-compose payload carrying the replier's own position (surface-specific). */
    replyComposeOptions: () => CommentComposeOptions;
    /** Optional sport teams [home (index 0), away (index 1)] forwarded to badges (Polymarket only). */
    teams?: [SportTeam?, SportTeam?];
    /** The page whose tab-row funnel filters this list (`TakesFilterButton`). */
    filterSurface?: TakesFilterSurface;
}

/**
 * The generic Comments tab body shared by every Orb comment surface: an
 * "Add a comment" entry, the tag-scoped infinite comment list (trimmed Lens
 * cells + one level of collapsed replies), and the empty fallback. Polymarket
 * events, perps and token pages each wrap it with their own tag filter, badge,
 * and compose payload; publishing always goes through
 * the internal Firefly Lens account (see `openCommentCompose` / `crossPost`).
 */
export const OrbCommentsSection = memo(function OrbCommentsSection({
    queryFilter,
    queryScopeKey,
    openCompose,
    renderBadge,
    replyComposeOptions,
    teams,
    target,
    acceptPost,
    filterSurface,
}: OrbCommentsSectionProps) {
    const listKey = `${ScrollListKey.Comment}:orb:${queryScopeKey}`;
    const isLogin = useIsLoginFirefly();
    // Takes publish through the Firefly Lens account, so signed-out users sign in first, as with `TakeButton`.
    const handleCompose = useCallback(() => {
        if (!isLogin) {
            openLoginModalWithGuard();
            return;
        }
        openCompose();
    }, [isLogin, openCompose]);

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['posts', Source.Lens, 'orb-comments', queryScopeKey],
        queryFn: ({ pageParam }) => getLensPostsByLpt1Tags(queryFilter, createIndicator(undefined, pageParam)),
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        select: (data) => data.pages.flatMap((x) => x.data),
    });
    const filteredResult = useFilteredTakes({
        surface: filterSurface,
        scopeKey: queryScopeKey,
        target,
        acceptPost,
        queryResult,
    });

    return (
        <div className="px-4 pt-4">
            <ClickableButton
                className="mb-3 flex h-10 w-full items-center rounded-full border border-line bg-primaryBottom px-4 text-left text-medium text-second"
                onClick={handleCompose}
            >
                <Trans>Share your take…</Trans>
            </ClickableButton>

            <ListInPage
                source={Source.Lens}
                queryResult={filteredResult}
                VirtualListProps={{
                    listKey,
                    computeItemKey: (index, post) => `${post.postId}-${index}`,
                    // eslint-disable-next-line react/no-unstable-nested-components -- render prop, not a component
                    itemContent: (index, post) => {
                        const context = readTakeContext(post);
                        const footer = (
                            <OrbReplies post={post} teams={teams} renderBadge={renderBadge} takeContext={context} />
                        );
                        if (context) {
                            return (
                                <TakeCell
                                    key={post.postId}
                                    post={post}
                                    context={context}
                                    target={target}
                                    listKey={listKey}
                                    index={index}
                                    replyComposeOptions={replyComposeOptions()}
                                    footer={footer}
                                />
                            );
                        }
                        return (
                            <OrbCommentCell
                                key={post.postId}
                                post={post}
                                teams={teams}
                                listKey={listKey}
                                index={index}
                                badge={renderBadge(post)}
                                // Thread the replier's own position onto replies opened
                                // from this top-level comment so the reply renders a pill too.
                                replyComposeOptions={replyComposeOptions()}
                                footer={footer}
                            />
                        );
                    },
                }}
                loadMoreFallback={<LoadMoreFallback fetchNextPage={filteredResult.fetchNextPage} />}
                NoResultsFallbackProps={{
                    size: 'md',
                    icon: <MailIcon />,
                    message: <Trans>Be the first to share your take!</Trans>,
                }}
            />
        </div>
    );
});
