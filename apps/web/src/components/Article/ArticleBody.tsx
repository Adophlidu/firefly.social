'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ArticleCard } from '@dimensiondev/ui/ArticleCard';
import { ArticleCardTitle } from '@dimensiondev/ui/ArticleCardTitle';
import type { MouseEvent } from 'react';

import { ArticleActions } from '#/components/Article/ArticleActions.js';
import { ArticleAuthor } from '#/components/Article/ArticleAuthor.js';
import { ArticleExcerptPreview } from '#/components/Article/ArticleExcerptPreview.js';
import { ImageAsset } from '#/components/Posts/ImageAsset.js';
import { IS_APPLE, IS_SAFARI } from '#/constants/browser.js';
import { Link } from '#/esm/Link.js';
import { resolveArticleCoverUrlSync } from '#/helpers/resolveArticleCoverUrl.js';
import type { Article } from '#/providers/types/Article.js';

interface Props {
    cover?: string;
    article: Article;
    onClick?: () => void;
    href?: string;
    onHrefClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export function ArticleBody({ cover, article, onClick, href, onHrefClick }: Props) {
    const isMedium = useIsMedium();
    const hero = cover ?? resolveArticleCoverUrlSync(article) ?? undefined;

    return (
        <ArticleCard
            cover={
                hero ? (
                    <ImageAsset
                        disableLoadHandler
                        src={hero}
                        width={510}
                        height={260}
                        className="size-full object-cover"
                        alt={article.title}
                    />
                ) : undefined
            }
            title={
                <ArticleCardTitle
                    title={article.title}
                    className="text-[18px]"
                    clampHeightFallback={IS_SAFARI ? IS_APPLE : undefined}
                />
            }
            excerpt={<ArticleExcerptPreview article={article} />}
            author={<ArticleAuthor className="relative z-1 min-w-0" article={article} />}
            actions={isMedium ? <ArticleActions article={article} /> : null}
            onClick={onClick}
            href={href}
            ariaLabel={article.title}
            onHrefClick={onHrefClick}
            LinkComponent={Link}
        />
    );
}
