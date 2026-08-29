import { ArticlePlatform, Source } from '@dimensiondev/enums';
import { useHover } from '@dimensiondev/hooks/useHover';
import { useMount } from '@dimensiondev/hooks/useMount';
import { CollapsedContent } from '@dimensiondev/ui/CollapsedContent';
import { ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { oembedWorker } from '@dimensiondev/workers-client';
import { useQuery } from '@tanstack/react-query';
import { first, isUndefined } from 'lodash-es';
import { memo, type MouseEvent, useCallback, useRef } from 'react';

import { ActivityCellArticleAction } from '#/components/ActivityCell/Article/ActivityCellArticleAction.js';
import { ArticleBody } from '#/components/Article/ArticleBody.js';
import { SingleArticleHeader } from '#/components/Article/SingleArticleHeader.js';
import { FeedFollowSource } from '#/components/FeedFollowSource.js';
import { queryClient } from '#/configs/queryClient.js';
import { getArticleUrl } from '#/helpers/getArticleUrl.js';
import { resolveArticleCoverUrlSync } from '#/helpers/resolveArticleCoverUrl.js';
import { useFireflyIdentity } from '#/hooks/useFireflyIdentity.js';
import { captureArticleClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import type { Article } from '#/providers/types/Article.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { type LinkDigested, PayloadType } from '#/types/og.js';
import type { ResponseJson } from '#/types/utility.js';

export interface SingleArticleProps {
    article: Article;
    listKey?: string;
    index?: number;
    isBookmark?: boolean;
}

export const SingleArticle = memo<SingleArticleProps>(function SingleArticleProps({
    article,
    listKey,
    index,
    isBookmark,
}) {
    const setScrollIndex = useGlobalState.use.setScrollIndex();
    const identity = useFireflyIdentity(Source.Wallet, article.author.id);
    const root = useRef(null!);
    const isHover = useHover(root);
    const articleUrl = getArticleUrl(article);

    const syncCover = resolveArticleCoverUrlSync(article);
    const cover = useQuery({
        queryKey: ['article', 'cover', article.id],
        enabled: !syncCover && article.platform === ArticlePlatform.Mirror && !!article.origin,
        queryFn: async () => {
            const res = await oembedWorker.oembed.$get({ query: { link: article.origin! } });
            const payload = (await res.json()) as ResponseJson<LinkDigested>;
            if (payload.success && payload.data.payload?.type === PayloadType.Mirror) {
                return payload.data.payload.cover;
            }
            return null;
        },
    });

    useMount(() => {
        if (!article.id) return;
        queryClient.setQueryData(['article-detail', article.id], article);
    });

    const isMuted = article.author.isMuted;

    const handleArticleLinkClick = useCallback(
        (event: MouseEvent<HTMLAnchorElement>) => {
            const selection = window.getSelection();
            if (selection && selection.toString().length !== 0) {
                event.preventDefault();
                return;
            }
            if (listKey && !isUndefined(index)) setScrollIndex(listKey, index);
            captureArticleClickEvent(article.platform, identity.id);
        },
        [article.platform, index, listKey, setScrollIndex, identity.id],
    );

    const handleLinkClick = useCallback(() => {
        if (listKey && !isUndefined(index)) setScrollIndex(listKey, index);
    }, [listKey, index, setScrollIndex]);

    return (
        <article
            ref={root}
            className="border-b border-line bg-bottom px-3 py-2 hover:bg-bg max-md:px-4 max-md:py-3 md:px-4 md:py-3"
        >
            <ShareButtonWithAnimationContext value={isHover}>
                {!isBookmark ? <FeedFollowSource source={first(article.followingSources)} /> : null}
                <SingleArticleHeader article={article} isBookmark={isBookmark} onClickLink={handleLinkClick} />
                {isMuted ? (
                    <CollapsedContent className="mt-2 pl-[52px]" authorMuted isQuote={false} />
                ) : (
                    <div className="-mt-2 pl-[52px]">
                        {!isBookmark ? (
                            <ActivityCellArticleAction type={article.type} platform={article.platform} />
                        ) : null}
                        <ArticleBody
                            cover={cover.data ?? syncCover ?? undefined}
                            article={article}
                            href={articleUrl}
                            onHrefClick={handleArticleLinkClick}
                        />
                    </div>
                )}
            </ShareButtonWithAnimationContext>
        </article>
    );
});
