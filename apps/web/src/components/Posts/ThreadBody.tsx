'use client';

import { useRouter } from '@bprogress/next';
import { PageRoute, Source } from '@dimensiondev/enums';
import { useHover } from '@dimensiondev/hooks/useHover';
import { ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { cn } from '@dimensiondev/utils/cn';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { motion } from 'framer-motion';
import { isUndefined } from 'lodash-es';
import { forwardRef, memo, useRef } from 'react';

import { PostActions } from '#/components/Actions/PostActions.js';
import { PostActionsWithGrid } from '#/components/Actions/PostActionsWithGrid.js';
import { PostStatistics } from '#/components/Actions/PostStatistics.js';
import { NoSSR } from '#/components/NoSSR.js';
import { FeedActionType } from '#/components/Posts/ActionType.js';
import { PostBody } from '#/components/Posts/PostBody.js';
import { PostHeader } from '#/components/Posts/PostHeader.js';
import { TAKE_ACTIONS_MASK, TAKE_REPLY_COMPOSE_OPTIONS } from '#/components/Takes/takeActions.js';
import { TakeAuthorBadge } from '#/components/Takes/TakeAuthorBadge.js';
import { TakeQuotedCard } from '#/components/Takes/TakeQuotedCard.js';
import { queryClient } from '#/configs/queryClient.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { usePathname } from '#/esm/navigation.js';
import { getPostUrl } from '#/helpers/getPostUrl.js';
import { readTakeDetailContext } from '#/helpers/ltp1Takes.js';
import { setPostNavigationSnapshot } from '#/helpers/postNavigationSnapshot.js';
import { useIsProfileMuted } from '#/hooks/useIsProfileMuted.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

export interface ThreadBodyProps {
    post: Post;
    disableAnimate?: boolean;
    isLast?: boolean;
    listKey?: string;
    index?: number;
    showTranslate?: boolean;
    isDetail?: boolean;
    hideAttachments?: boolean;
}

export const ThreadBody = memo(
    forwardRef<HTMLElement, ThreadBodyProps>(function ThreadBody(
        { post, disableAnimate, isLast = false, showTranslate = false, isDetail, listKey, index, hideAttachments },
        ref,
    ) {
        const router = useRouter();
        const { setScrollIndex } = useGlobalState();

        const pathname = usePathname();
        const isDetailPage = isRoutePathname(pathname, PageRoute.PostDetail, true);
        const isFollowingPage = isRoutePathname(pathname, PageRoute.FollowingPosts, true);

        const link = getPostUrl(post);
        const muted = useIsProfileMuted(
            post.author.source,
            post.author.profileId,
            post.author.viewerContext?.muting,
            // in following page, we already have post author blocking status on lens
            !isFollowingPage || post.source !== Source.Lens,
        );

        const showAction = !post.isHidden && !muted;

        const isSamePost = isDetailPage && link.includes(pathname);
        // A Take above a reply (its parent or thread root) keeps the Take cell's badge, card and actions.
        const takeContext = readTakeDetailContext(post, FEATURE_FLAGS.comments);

        const hoverRef = useRef<HTMLElement>(null!);
        const isHover = useHover(hoverRef);

        return (
            <motion.article
                ref={(node: HTMLElement | null) => {
                    hoverRef.current = node!;
                    if (typeof ref === 'function') ref(node);
                    else if (ref) ref.current = node;
                }}
                initial={!disableAnimate ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={cn('scroll-m-[75px] bg-bottom', {
                    'cursor-pointer': !isSamePost,
                })}
                onClick={() => {
                    const selection = window.getSelection();
                    if (selection && selection.toString().length !== 0) return;
                    if (isSamePost) return;

                    setPostNavigationSnapshot(post);

                    if (post.fireflyArticleUrl) {
                        queryClient.removeQueries({
                            queryKey: [post.source, 'post-detail', post.postId],
                        });
                    }

                    router.push(link);
                }}
                data-href={link}
            >
                <ShareButtonWithAnimationContext value={isHover}>
                    <NoSSR mode="mounted">
                        <FeedActionType isDetail={isDetail} post={post} isThread />
                    </NoSSR>
                    <PostHeader
                        showDate={!!isDetail && !isLast}
                        showAskChat={!!isDetail && isSamePost}
                        post={post}
                        hideHeaderHandle={!!takeContext}
                        hideNonFireflySourceIcon={!!takeContext}
                        badge={takeContext ? <TakeAuthorBadge post={post} context={takeContext} /> : undefined}
                        onClickProfileLink={() => {
                            if (listKey && !isUndefined(index)) setScrollIndex(listKey, index);
                        }}
                    />
                    <div className="flex">
                        {isDetail && isLast ? null : (
                            <div
                                className={cn('ml-5 mr-8 border-[0.8px]', {
                                    'border-transparent bg-transparent dark:border-transparent dark:bg-none': isLast,
                                    'border-gray-300 bg-gray-300 dark:border-gray-700 dark:bg-gray-700': !isLast,
                                })}
                            />
                        )}

                        <div
                            className={cn('w-full min-w-0 max-w-[calc(100%_-_53px)]', {
                                'pb-5': !isLast,
                                'md:-mt-[14px]': !isDetailPage || !isLast,
                            })}
                        >
                            <PostBody
                                post={post}
                                disableAnimate={disableAnimate}
                                disablePadding
                                showTranslate={showTranslate}
                                isDetail={isDetail}
                                hideAttachments={hideAttachments}
                                fireflyArticleToggle={!!isDetail && !isLast && !isSamePost}
                            />
                            {takeContext ? (
                                <div className="mb-2 empty:hidden" data-testid="take-quoted-card">
                                    <TakeQuotedCard context={takeContext} />
                                </div>
                            ) : null}
                            <NoSSR mode="mounted">
                                {showAction ? (
                                    isDetail && isLast ? null : (
                                        <PostActions
                                            hideDate={!!isDetail && !isLast}
                                            post={post}
                                            disabled={post.isHidden}
                                            disablePadding
                                            actionsMask={takeContext ? TAKE_ACTIONS_MASK : undefined}
                                            showLikeCount={!!takeContext}
                                            commentComposeOptions={takeContext ? TAKE_REPLY_COMPOSE_OPTIONS : undefined}
                                            onSetScrollIndex={() => {
                                                if (listKey && !isUndefined(index)) setScrollIndex(listKey, index);
                                            }}
                                        />
                                    )
                                ) : null}
                            </NoSSR>
                        </div>
                    </div>
                    <NoSSR mode="mounted">
                        {showAction && isDetail && isLast ? (
                            <div className="-mx-4">
                                <PostStatistics post={post} className="mb-1.5 px-4" />
                                <PostActionsWithGrid
                                    isDetail={isDetail}
                                    disablePadding
                                    post={post}
                                    disabled={post.isHidden}
                                    className="mt-0 border-y border-line py-3 pl-2.5 pr-4"
                                />
                            </div>
                        ) : null}
                    </NoSSR>
                </ShareButtonWithAnimationContext>
            </motion.article>
        );
    }),
);
