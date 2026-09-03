import { EngagementType, ScrollListKey } from '@dimensiondev/enums';

import type { PostEngagementListProps } from '#/components/Engagement/type.js';
import { useEngagementList } from '#/components/Engagement/useEngagementList.js';
import { ListInPage } from '#/components/ListInPage.js';
import { SinglePost } from '#/components/Posts/SinglePost.js';

export function QuoteList({ postId, type, source }: PostEngagementListProps) {
    const queryResult = useEngagementList({
        queryKey: [type === EngagementType.Quotes ? 'posts' : 'profiles', source, 'engagements', type, postId],
        postId,
        source,
        fetchPage: (provider, id, indicator) => provider.getPostsQuoteOn(id, indicator),
    });

    const listKey = `${ScrollListKey.Engagement}:${postId}:${type}`;
    return (
        <ListInPage
            source={source}
            key={type}
            queryResult={queryResult}
            VirtualListProps={{
                listKey,
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                itemContent: (index, post) => (
                    <SinglePost key={post.publicationId} post={post} index={index} keepMutedSpace />
                ),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20',
            }}
        />
    );
}
