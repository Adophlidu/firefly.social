'use client';

import { useRouter } from '@bprogress/next';
import { PageRoute, Source } from '@dimensiondev/enums';
import { useHover } from '@dimensiondev/hooks/useHover';
import { ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { classNames } from '@dimensiondev/utils/classNames';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { motion } from 'framer-motion';
import { isUndefined } from 'lodash-es';
import { usePathname } from 'next/navigation.js';
import { forwardRef, memo, useRef } from 'react';

import { PostActions } from '#/components/Actions/PostActions.js';
import { PostActionsWithGrid } from '#/components/Actions/PostActionsWithGrid.js';
import { PostStatistics } from '#/components/Actions/PostStatistics.js';
import { NoSSR } from '#/components/NoSSR.js';
import { FeedActionType } from '#/components/Posts/ActionType.js';
import { PostBody } from '#/components/Posts/PostBody.js';
import { PostHeader } from '#/components/Posts/PostHeader.js';
import { queryClient } from '#/configs/queryClient.js';
import { getPostUrl } from '#/helpers/getPostUrl.js';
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
                className={classNames('scroll-m-[75px] bg-bottom', {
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
                        onClickProfileLink={() => {
                            if (listKey && !isUndefined(index)) setScrollIndex(listKey, index);
                        }}
                    />
                    <div className="flex">
                        {isDetail && isLast ? null : (
                            <div
                                className={classNames('ml-5 mr-8 border-[0.8px]', {
                                    'border-transparent bg-transparent dark:border-transparent dark:bg-none': isLast,
                                    'border-gray-300 bg-gray-300 dark:border-gray-700 dark:bg-gray-700': !isLast,
                                })}
                            />
                        )}

                        <div
                            className={classNames('w-full min-w-0 max-w-[calc(100%_-_53px)]', {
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
                            <NoSSR mode="mounted">
                                {showAction ? (
                                    isDetail && isLast ? null : (
                                        <PostActions
                                            hideDate={!!isDetail && !isLast}
                                            post={post}
                                            disabled={post.isHidden}
                                            disablePadding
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
                                    className="!mt-0 border-y border-line py-3 pl-2.5 pr-4"
                                />
                            </div>
                        ) : null}
                    </NoSSR>
                </ShareButtonWithAnimationContext>
            </motion.article>
        );
    }),
);
