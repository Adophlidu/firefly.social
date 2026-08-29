'use client';

import { ArticleExcerptPreview as ExcerptPreview } from '@dimensiondev/ui/ArticleExcerptPreview';
import { memo } from 'react';

import { getArticleExcerpt, getArticlePreviewContent } from '#/helpers/getArticleExcerpt.js';
import type { Article } from '#/providers/types/Article.js';

const TIMELINE_EXCERPT_MAX_LENGTH = 600;
const TIMELINE_PREVIEW_SOURCE_MAX_LENGTH = 1200;

interface ArticleExcerptPreviewProps {
    article: Article;
}

export const ArticleExcerptPreview = memo(function ArticleExcerptPreview({ article }: ArticleExcerptPreviewProps) {
    const excerpt = getArticleExcerpt(article, TIMELINE_EXCERPT_MAX_LENGTH);
    const markdown = getArticlePreviewContent(article, TIMELINE_PREVIEW_SOURCE_MAX_LENGTH);
    if (!excerpt || !markdown) return null;

    return <ExcerptPreview markdown={markdown} />;
});
