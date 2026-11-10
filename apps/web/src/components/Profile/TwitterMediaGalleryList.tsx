'use client';

import ProtectedIcon from '@dimensiondev/assets/protected.svg';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { ScrollListKey, SocialProfileCategory, Source } from '@dimensiondev/enums';
import { ProtectedPostsDescription, ProtectedPostsMessage } from '@dimensiondev/ui/ProtectedPostsMessage';
import { cn } from '@dimensiondev/utils/cn';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import type { GridItemProps, GridListProps } from 'react-virtuoso';

import { GridListInPage } from '#/components/GridListInPage.js';
import { TwitterMediaGalleryItem } from '#/components/Profile/TwitterMediaGalleryItem.js';
import { hasPostPreviewAttachments } from '#/helpers/getPostPreviewAttachments.js';
import { getPostsSelector } from '#/helpers/getPostsSelector.js';
import { resolveProviderOptions, resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsProfileProtected } from '#/hooks/useIsProfileProtected.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function GridList({ className, children, ...props }: GridListProps) {
    return (
        <div {...props} className={cn('grid grid-cols-3 gap-1', className)}>
            {children}
        </div>
    );
}

function GridItem({ children, ...props }: GridItemProps) {
    return <div {...props}>{children}</div>;
}

const TwitterMediaGalleryGridComponents = {
    List: GridList,
    Item: GridItem,
};

function getTwitterMediaGalleryItemContent(_: number, post: Post) {
    return <TwitterMediaGalleryItem post={post} />;
}

interface TwitterMediaGalleryListProps {
    profileId: string;
}

export function TwitterMediaGalleryList({ profileId }: TwitterMediaGalleryListProps) {
    const isLogin = useIsLogin(Source.Twitter);
    const isProtected = useIsProfileProtected(Source.Twitter, profileId);
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['posts', Source.Twitter, 'posts-of', 'medias', profileId, isLogin],
        queryFn: async ({ pageParam }) => {
            if (!profileId) return createPageable<Post>(EMPTY_LIST, createIndicator());

            // Prefer the official X API for media when signed in (the nitter media endpoint is
            // unreliable); fall back to nitter otherwise. Keep the provider consistent across
            // pages by deriving it from the cursor format.
            const provider = resolveSocialMediaProvider(
                Source.Twitter,
                resolveProviderOptions(Source.Twitter, pageParam) ?? {
                    [Source.Twitter]: isLogin ? 'twitter' : 'nitter',
                },
            );
            return provider.getMediaPostsByProfileId(profileId, createIndicator(undefined, pageParam));
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select: (data) => getPostsSelector(Source.Twitter)(data).filter(hasPostPreviewAttachments),
    });

    return (
        <GridListInPage
            queryResult={queryResult}
            className="mt-2"
            NoResultsFallbackProps={{
                illustration: isProtected ? ProtectedIcon : undefined,
                message: isProtected ? <ProtectedPostsMessage /> : undefined,
                description: isProtected ? <ProtectedPostsDescription /> : undefined,
            }}
            VirtualGridListProps={{
                listKey: `${ScrollListKey.Profile}:${SocialProfileCategory.Media}:${profileId}`,
                components: TwitterMediaGalleryGridComponents,
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                itemContent: getTwitterMediaGalleryItemContent,
            }}
        />
    );
}
