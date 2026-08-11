import ProtectedIcon from '@dimensiondev/assets/protected.svg';
import { EMPTY_LIST } from '@dimensiondev/constants';
import type { SocialSource } from '@dimensiondev/enums';
import { ScrollListKey, SocialProfileCategory, Source } from '@dimensiondev/enums';
import { ProtectedPostsMessage } from '@dimensiondev/ui/ProtectedPostsMessage';
import { createIndicator, createPageable } from '@dimensiondev/utils';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { ListInPage } from '#/components/ListInPage.js';
import { TwitterMediaGalleryList } from '#/components/Profile/TwitterMediaGalleryList.js';
import { getPostItemContent } from '#/components/VirtualList/getPostItemContent.js';
import { getPostsSelector } from '#/helpers/getPostsSelector.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useIsProfileProtected } from '#/hooks/useIsProfileProtected.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface MediaListProps {
    profileId: string;
    source: SocialSource;
}

function DefaultMediaList({ profileId, source }: MediaListProps) {
    const isProtected = useIsProfileProtected(source, profileId);
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['posts', source, 'posts-of', 'medias', profileId],

        queryFn: async ({ pageParam }) => {
            if (!profileId) return createPageable<Post>(EMPTY_LIST, createIndicator());
            const provider = resolveSocialMediaProvider(source);
            const posts = await provider.getMediaPostsByProfileId(profileId, createIndicator(undefined, pageParam));
            return posts;
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select: getPostsSelector(source),
    });

    return (
        <ListInPage
            source={source}
            key={source}
            queryResult={queryResult}
            VirtualListProps={{
                listKey: `${ScrollListKey.Profile}:${SocialProfileCategory.Media}:${profileId}`,
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                itemContent: (index, post) => getPostItemContent(index, post),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20',
                icon: isProtected ? <ProtectedIcon width={190} height={50} className="text-third" /> : undefined,
                message: isProtected ? (
                    <ProtectedPostsMessage
                        titleLabel={<Trans>These posts are protected</Trans>}
                        messageLabel={
                            <Trans>
                                Only approved followers can see these posts.
                                <br />
                                To request access, click Follow.
                            </Trans>
                        }
                    />
                ) : undefined,
            }}
        />
    );
}

export function MediaList({ profileId, source }: MediaListProps) {
    if (source === Source.Twitter) {
        return <TwitterMediaGalleryList profileId={profileId} />;
    }

    return <DefaultMediaList profileId={profileId} source={source} />;
}
