import { ArticlePlatform } from '@dimensiondev/enums';

import { omitLeadingArticleCoverImage } from '#/helpers/omitLeadingArticleCoverImage.js';
import type { Article } from '#/providers/types/Article.js';

export function getArticleHtmlContent(
    article: Pick<Article, 'platform' | 'content' | 'htmlContent'>,
    coverUrl?: string | null,
) {
    if (article.platform === ArticlePlatform.Matters) {
        return omitLeadingArticleCoverImage(article.htmlContent ?? article.content, coverUrl);
    }

    return article.content;
}
