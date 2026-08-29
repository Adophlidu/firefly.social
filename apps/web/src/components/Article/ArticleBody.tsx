'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ARTICLE_COVER_FRAME_CLASSNAME } from '@dimensiondev/ui/ArticleExcerptPreview';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { classNames } from '@dimensiondev/utils/classNames';
import type { MouseEvent, ReactNode } from 'react';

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

    const className =
        'relative mt-[6px] flex flex-col gap-2 rounded-2xl border border-secondaryLine bg-bg p-3 text-left text-main';

    const children: ReactNode = (
        <>
            {hero ? (
                <div className={classNames('mb-3', ARTICLE_COVER_FRAME_CLASSNAME)}>
                    <ImageAsset
                        disableLoadHandler
                        src={hero}
                        width={510}
                        height={260}
                        className="size-full object-cover"
                        alt={article.title}
                    />
                </div>
            ) : null}
            <h1
                className={classNames('line-clamp-2 text-left text-[18px] font-bold leading-5', {
                    'max-h-[40px]': IS_SAFARI && IS_APPLE,
                })}
            >
                {article.title}
            </h1>
            {hero ? null : <ArticleExcerptPreview article={article} />}
            <div className="flex min-w-0 items-center justify-between">
                <ArticleAuthor className="relative z-1 min-w-0" article={article} />
                <div className="hidden h-7 shrink-0 min-[619px]:block">
                    {isMedium ? <ArticleActions article={article} /> : null}
                </div>
            </div>
        </>
    );

    const cardLink = href ? (
        <Link
            className="absolute inset-0 z-0"
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            prefetch={false}
            onClick={onHrefClick}
            aria-label={article.title}
        />
    ) : null;

    if (onClick) {
        return (
            <ClickableArea as="article" onClick={onClick} className={className}>
                {children}
            </ClickableArea>
        );
    }

    return (
        <div className={className}>
            {children}
            {cardLink}
        </div>
    );
}
