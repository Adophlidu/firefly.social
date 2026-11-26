'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { Source } from '@dimensiondev/enums';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { cn } from '@dimensiondev/utils/cn';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Plural, Trans } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';
import { memo, type ReactNode, useState } from 'react';

import { PlainCommentCell } from '#/components/Posts/PlainCommentCell.js';
import { TakeAuthorBadge } from '#/components/Takes/TakeAuthorBadge.js';
import { STALE_TIMES } from '#/constants/query.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import { resolveProviderOptions, resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { SportTeam } from '#/types/prediction.js';

export interface TakeRepliesProps {
    /** The parent post whose Lens comments (replies) are rendered. */
    post: Post;
    /** Optional sport teams [home (index 0), away (index 1)] forwarded to each reply's PositionBadge. */
    teams?: [SportTeam?, SportTeam?];
    /**
     * Position-pill override for each reply, mirroring `PlainCommentCell.badge`.
     * Non-Polymarket surfaces (perps, token) pass their own badge renderer;
     * omitted, replies fall back to the default Polymarket `PositionBadge`.
     */
    renderBadge?: (post: Post) => ReactNode;
    /**
     * The parent Take's context. Replies under a Take show the live author
     * badge for the Take's target in their header, like the Take itself.
     */
    takeContext?: Ltp1Context | null;
}

const REPLIES_PAGE_INCREMENT = 10;

/**
 * A single level of replies under a Take or a legacy comment (FW-7875 — matches the Figma
 * hierarchy: one indented reply level only). Rendered as the comment cell's
 * footer, below the action bar and inside the cell border. Each reply hides its
 * comment action (Like / Tip / Share only) so no deeper nesting is possible.
 * The list starts collapsed behind an "N Replies" pill that also collapses it,
 * and pages 10 at a time via "Show More". Reply compose is left to the top-level comment cell.
 * Clicks are stopped from bubbling so toggling/expanding doesn't trigger the
 * parent comment's navigate-on-click.
 */
export const TakeReplies = memo(function TakeReplies({ post, teams, renderBadge, takeContext }: TakeRepliesProps) {
    const [expanded, setExpanded] = useState(false);
    const [visibleCount, setVisibleCount] = useState(REPLIES_PAGE_INCREMENT);

    // Eagerly fetch the first page of replies. Lens's denormalized
    // `stats.comments` undercounts reply threads on these surfaces — a post can carry real
    // replies while `stats.comments === 0` (verified against postReferences),
    // so the stat can't gate the "N Replies" toggle. The reply graph
    // (getCommentsById) is the only reliable existence/count signal here. One
    // cached request per comment; expanding later reuses the same cache.
    const queryResult = useInfiniteQuery({
        queryKey: takeQueryKeys.repliesOf(post.postId),
        queryFn: async ({ pageParam }) => {
            const provider = resolveSocialMediaProvider(Source.Lens, resolveProviderOptions(Source.Lens, pageParam));
            return provider.getCommentsById(post.postId, createIndicator(undefined, pageParam));
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        select: (data) => data.pages.flatMap((x) => x.data),
        staleTime: STALE_TIMES.MINUTE_5,
    });

    const replies = queryResult.data ?? EMPTY_LIST;
    // `stats.comments` is the claimed total but unreliable for these threads;
    // `replies.length` is the verified floor (fetched first page). Take the max
    // so the toggle shows whenever replies exist and never under-displays a
    // count we've actually verified.
    const replyCount = Math.max(post.stats?.comments ?? 0, replies.length);

    if (replyCount <= 0) return null;

    const visible = expanded ? replies.slice(0, visibleCount) : EMPTY_LIST;
    const hasMore = visibleCount < replies.length || !!queryResult.hasNextPage;

    return (
        <div className="ml-[52px] mt-1 flex flex-col gap-3" onClick={stopPropagation}>
            <button
                type="button"
                aria-expanded={expanded}
                className="flex items-center gap-1 self-start rounded-[20px] bg-bg px-3 py-2 text-xs font-medium leading-[14px] text-second hover:bg-lightBg"
                onClick={() => setExpanded((value) => !value)}
            >
                <Plural value={replyCount} one="# Reply" other="# Replies" />
                <ChevronDownIcon width={14} height={14} className={cn('shrink-0', { 'rotate-180': expanded })} />
            </button>

            {visible.map((reply) => (
                <PlainCommentCell
                    key={reply.postId}
                    post={reply}
                    teams={teams}
                    hideCommentAction
                    compact
                    {...(takeContext
                        ? {
                              headerBadge: <TakeAuthorBadge post={reply} context={takeContext} />,
                          }
                        : { badge: renderBadge?.(reply) })}
                />
            ))}

            {expanded && hasMore ? (
                <button
                    type="button"
                    className="w-full text-center text-xs font-medium leading-[14px] text-second hover:text-main"
                    onClick={() => {
                        if (visibleCount < replies.length) setVisibleCount((c) => c + REPLIES_PAGE_INCREMENT);
                        else if (!queryResult.isFetchingNextPage) queryResult.fetchNextPage();
                    }}
                >
                    <Trans>Show More</Trans>
                </button>
            ) : null}
        </div>
    );
});
