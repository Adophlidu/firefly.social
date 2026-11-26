'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import type { SocialSource } from '@dimensiondev/enums';
import { ScrollListKey, Source } from '@dimensiondev/enums';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { memo, useMemo } from 'react';

import { CommentsFooter, type CommentsFooterProps } from '#/components/Comments/CommentsFooter.js';
import { HideComments } from '#/components/HideComments.js';
import { ListInPage } from '#/components/ListInPage.js';
import { LegacyCommentBodyFooter } from '#/components/Posts/LegacyCommentBodyFooter.js';
import { getPostItemContent } from '#/components/VirtualList/getPostItemContent.js';
import { hasNotFoundError } from '#/helpers/hasNotFoundError.js';
import { resolveProviderOptions, resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { enrichPostWithFireflyArticle } from '#/services/getPostById.js';

interface CommentListProps {
    postId: string;
    source: SocialSource;
    excludePostIds?: string[];
    customScrollParent?: HTMLElement | null;
}

const CommentListComponents = {
    Footer: CommentsFooter,
};

export const CommentList = memo<CommentListProps>(function CommentList({
    postId,
    source,
    excludePostIds = EMPTY_LIST,
    customScrollParent,
}) {
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['posts', source, 'comments', postId],
        queryFn: async ({ pageParam }) => {
            if (!postId) return createPageable<Post>(EMPTY_LIST, createIndicator());

            const provider = resolveSocialMediaProvider(source, resolveProviderOptions(source, pageParam));
            const comments = await provider
                .getCommentsById(postId, createIndicator(undefined, pageParam))
                .catch((error: unknown) => {
                    // A deleted parent post is an expected state, not a failure: settle
                    // on an empty terminal page instead of crashing the boundary.
                    if (hasNotFoundError(error)) return createPageable<Post>(EMPTY_LIST, createIndicator());
                    throw error;
                });

            if (source === Source.Bsky) {
                const enrichedData = await Promise.all(comments.data.map(enrichPostWithFireflyArticle));
                return { ...comments, data: enrichedData };
            }

            return comments;
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        refetchOnMount: source === Source.Bsky ? 'always' : undefined,
        // Bsky replies are filtered with the signed-in user's moderation preferences.
        // Do not hydrate a server-side anonymous result into the user's query cache.
        meta: source === Source.Bsky ? { viewerScoped: true } : undefined,
        select(data) {
            return data.pages.flatMap((x) => x.data).filter((x) => !excludePostIds.includes(x.postId));
        },
    });

    const context = useMemo(
        () => ({
            postId,
            source,
        }),
        [postId, source],
    );

    return (
        <>
            <ListInPage<Post, CommentsFooterProps['context']>
                source={source}
                key={source}
                queryResult={queryResult}
                VirtualListProps={{
                    listKey: `${ScrollListKey.Comment}:${postId}`,
                    computeItemKey: (index, post) => `${post.postId}-${index}`,
                    itemContent: (index, post) =>
                        getPostItemContent(index, post, `${ScrollListKey.Comment}:${postId}`, {
                            isComment: true,
                            bodyFooter: <LegacyCommentBodyFooter post={post} />,
                        }),
                    context,
                    components: CommentListComponents,
                    ...(customScrollParent ? { customScrollParent, useWindowScroll: false } : undefined),
                }}
                NoResultsFallbackProps={{
                    size: 'md',
                    icon: <MailIcon />,
                    message: <Trans>Be the first one to comment!</Trans>,
                }}
            />
            {queryResult.data.length <= 0 ? (
                <HideComments
                    source={source}
                    excludePostIds={excludePostIds}
                    postId={postId}
                    className="border-t border-t-line"
                />
            ) : null}
        </>
    );
});
