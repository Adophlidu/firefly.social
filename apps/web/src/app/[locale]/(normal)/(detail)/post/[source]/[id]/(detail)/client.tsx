'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { MIN_POST_SIZE_PER_THREAD } from '@dimensiondev/constants/static';
import type { SocialSource } from '@dimensiondev/enums';
import { SearchType, Source } from '@dimensiondev/enums';
import { useFixedScrollInToViewBeforeUserInteraction } from '@dimensiondev/hooks/useFixedScrollInToViewBeforeUserInteraction';
import { useHover } from '@dimensiondev/hooks/useHover';
import { Loading } from '@dimensiondev/ui/Loading';
import { Section } from '@dimensiondev/ui/Section';
import { ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { noSSR } from 'foxact/no-ssr';
import { last } from 'lodash-es';
import { notFound, useSearchParams } from 'next/navigation.js';
import { memo, Suspense, useEffect, useRef, useState } from 'react';

import {
    getPostDetailQuery,
    getPostThreadQuery,
} from '#/app/[locale]/(normal)/(detail)/post/[source]/[id]/(detail)/query.js';
import { PostActionsWithGrid } from '#/components/Actions/PostActionsWithGrid.js';
import { PostStatistics } from '#/components/Actions/PostStatistics.js';
import { QuickReply } from '#/components/Actions/QuickReply.js';
import { ErrorBoundary } from '#/components/ErrorBoundary/index.js';
import { NoSSR } from '#/components/NoSSR.js';
import { NotFound } from '#/components/NotFound.js';
import { PostDetailEffect } from '#/components/PostDetailEffect.js';
import { PostDetailChannel } from '#/components/Posts/PostDetailChannel.js';
import { PostDetailPost } from '#/components/Posts/PostDetailPost.js';
import { DEFAULT_POST_DETAIL_META } from '#/components/Posts/postPresentation.js';
import { ThreadBody } from '#/components/Posts/ThreadBody.js';
import { TakeInlineReply } from '#/components/Takes/TakeInlineReply.js';
import { getTakePresentation } from '#/components/Takes/takePresentation.js';
import { queryClient } from '#/configs/queryClient.js';
import { TweetUnavailableError } from '#/constants/error.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { dynamic } from '#/esm/dynamic.js';
import { enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { mergePostDetailCache } from '#/helpers/mergePostDetailCache.js';
import { clearPostNavigationSnapshot } from '#/helpers/postNavigationSnapshot.js';
import { resolvePostDetailAllPosts } from '#/helpers/resolvePostDetailAllPosts.js';
import { readTakeDetailContext } from '#/helpers/takes/take.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { getPostById } from '#/services/getPostById.js';

const CommentList = dynamic(
    () => import('#/components/Comments/index.js').then((module) => ({ default: module.CommentList })),
    { ssr: false },
);

interface Props {
    id: string;
    source: SocialSource;
    initialPost: Post | null;
    /** Skip the server render and let the `loading` boundary resolve the post on the client. */
    clientOnly?: boolean;
}

interface PostDetailScrollRestorationProps {
    postId: string;
    lastThread?: string;
    threadsRef: Record<string, HTMLElement | null>;
}

const PostDetailScrollRestoration = memo(function PostDetailScrollRestoration({
    postId,
    lastThread,
    threadsRef,
}: PostDetailScrollRestorationProps) {
    const pinMore = useSearchParams().get('more');

    useFixedScrollInToViewBeforeUserInteraction(
        !(pinMore && !lastThread),
        pinMore ? threadsRef[lastThread || ''] : threadsRef[postId],
    );

    return null;
});

export function PageDetail({ id: postId, source, initialPost, clientOnly }: Props) {
    if (!postId) notFound();
    if (clientOnly) noSSR('post detail needs the viewer session');

    const detailQuery = getPostDetailQuery(source, postId);
    const { data: post } = useSuspenseQuery({
        ...detailQuery,
        initialData: initialPost ?? undefined,
    });
    const { data: threads } = useQuery(getPostThreadQuery(source, postId, post));
    const [threadsRef, setThreadsRef] = useState<Record<string, HTMLElement | null>>({});
    const actionsRootRef = useRef<HTMLDivElement>(null!);
    const isActionsHovered = useHover(actionsRootRef);

    const isUnavailableTweet =
        post?.source === Source.Twitter && post.metadata.content?.content === TweetUnavailableError.message;

    useEffect(() => {
        clearPostNavigationSnapshot({ source, postId });
        if (!initialPost) return;
        queryClient.setQueryData(getPostDetailQuery(source, postId).queryKey, (cached: Post | undefined) =>
            mergePostDetailCache(initialPost, cached),
        );
    }, [source, postId, initialPost]);

    useEffect(() => {
        if (isUnavailableTweet) {
            enqueueWarningMessage(TweetUnavailableError.message);
        }
    }, [isUnavailableTweet]);

    // X media is only resolvable with the user's session, so a server-rendered (hydrated) tweet
    // can arrive without attachments. Re-fetch once on the client and patch the cache only when the
    // authenticated response actually carries media, so the detail page doesn't render text-only.
    const postHasMedia = !!(post?.metadata.content?.attachments?.length || post?.metadata.content?.asset);
    const revalidatedMediaRef = useRef(false);
    useEffect(() => {
        if (post?.source !== Source.Twitter || postHasMedia || isUnavailableTweet) return;
        if (revalidatedMediaRef.current) return;
        revalidatedMediaRef.current = true;

        getPostById(source, postId)
            .then((fresh) => {
                const freshHasMedia = !!(
                    fresh?.metadata.content?.attachments?.length || fresh?.metadata.content?.asset
                );
                if (freshHasMedia) queryClient.setQueryData(getPostDetailQuery(source, postId).queryKey, fresh);
            })
            .catch(() => {});
    }, [post?.source, postHasMedia, isUnavailableTweet, source, postId]);

    const takeContext = post ? readTakeDetailContext(post, FEATURE_FLAGS.takes) : null;
    const take = post && takeContext ? getTakePresentation({ variant: 'detail', post, context: takeContext }) : null;
    const detailMeta = take?.detailMeta ?? DEFAULT_POST_DETAIL_META;
    // A Take keeps its own presentation; the author's follow-ups stay in the comment list.
    const allPosts = post && !takeContext ? resolvePostDetailAllPosts(post, threads) : EMPTY_LIST;
    const lastThread = last(allPosts)?.postId;

    // Check for null after queries - useSuspenseQuery handles loading states
    if (!post) notFound();

    if (isUnavailableTweet) {
        return (
            <NotFound
                text={
                    <Trans>
                        You're unable to view this Post because this account owner limits who can view their Posts.
                    </Trans>
                }
                search={{ text: <Trans>Search post</Trans>, searchText: '', searchType: SearchType.Posts }}
            />
        );
    }

    return (
        <article className="min-h-svh pb-20 md:pb-0">
            <Suspense fallback={null}>
                <PostDetailScrollRestoration postId={postId} lastThread={lastThread} threadsRef={threadsRef} />
            </Suspense>
            <PostDetailChannel post={post} />
            {allPosts.length >= MIN_POST_SIZE_PER_THREAD ? (
                <article className="px-4 py-3">
                    {allPosts.map((post, index) => {
                        return (
                            <ThreadBody
                                isDetail
                                post={post}
                                disableAnimate
                                showTranslate
                                key={post.postId}
                                isLast={index === allPosts.length - 1}
                                ref={(ref) => {
                                    setThreadsRef((prev) => ({ ...prev, [post.postId]: ref }));
                                }}
                            />
                        );
                    })}
                </article>
            ) : (
                <>
                    <PostDetailPost post={post} takeContext={takeContext} />

                    <Section title="Post Statistics And Actions">
                        <NoSSR>
                            <div ref={actionsRootRef}>
                                <ShareButtonWithAnimationContext value={isActionsHovered}>
                                    <PostStatistics
                                        post={post}
                                        condensed={detailMeta.condensedStatistics}
                                        className={detailMeta.statisticsClassName}
                                    />
                                    {!post.isHidden ? (
                                        <PostActionsWithGrid
                                            disablePadding
                                            post={post}
                                            isDetail
                                            disabled={post.isHidden}
                                            actionsMask={detailMeta.actionsMask}
                                            commentComposeOptions={detailMeta.commentComposeOptions}
                                            className={cn('mt-0 border-y border-line', detailMeta.actionsClassName)}
                                        />
                                    ) : null}
                                </ShareButtonWithAnimationContext>
                            </div>
                        </NoSSR>
                    </Section>
                    <Section title="Reply Post">
                        <NoSSR>
                            {take ? (
                                <TakeInlineReply post={post} commentComposeOptions={detailMeta.commentComposeOptions} />
                            ) : (
                                <QuickReply
                                    inline
                                    source={source}
                                    post={post}
                                    commentComposeOptions={detailMeta.commentComposeOptions}
                                />
                            )}
                        </NoSSR>
                    </Section>
                </>
            )}
            <Section title="Post Comments">
                <NoSSR mode="mounted">
                    <ErrorBoundary>
                        <Suspense
                            fallback={
                                <div className="min-h-lvh">
                                    <Loading />
                                </div>
                            }
                        >
                            <CommentList
                                postId={post.postId}
                                source={source}
                                excludePostIds={
                                    allPosts.length >= MIN_POST_SIZE_PER_THREAD ? allPosts.map((x) => x.postId) : []
                                }
                            />
                        </Suspense>
                    </ErrorBoundary>
                </NoSSR>
            </Section>
            <PostDetailEffect post={post} />
        </article>
    );
}
