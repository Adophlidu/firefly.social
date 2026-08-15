import { cacheLife } from 'next/cache.js';

import { compactArticleForPageTransfer } from '#/helpers/compactArticleForPageTransfer.js';
import { getArticleById } from '#/providers/firefly/article/getArticleById.js';
import type { Article } from '#/providers/types/Article.js';

export async function getArticleDetailPageData(articleId: string): Promise<Article | null> {
    'use cache';
    cacheLife({ revalidate: 300 });

    const article = await getArticleById(articleId);
    if (!article) return null;
    return compactArticleForPageTransfer(article);
}
