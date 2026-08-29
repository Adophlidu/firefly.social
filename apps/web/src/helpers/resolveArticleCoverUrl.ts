import { ArticlePlatform } from '@dimensiondev/enums';

import { extractFirstImageFromHtml } from '#/helpers/extractFirstImageFromHtml.js';
import { resolveMattersCoverUrl } from '#/helpers/resolveMattersCoverUrl.js';
import type { Article } from '#/providers/types/Article.js';

/** Cover URL we can resolve without a network fetch. */
export function resolveArticleCoverUrlSync(
    article: Pick<Article, 'platform' | 'coverUrl' | 'htmlContent' | 'content'>,
): string | null {
    const html = article.htmlContent ?? article.content;

    if (article.platform === ArticlePlatform.Matters) {
        return resolveMattersCoverUrl(html, article.coverUrl) ?? extractFirstImageFromHtml(html);
    }

    return article.coverUrl ?? extractFirstImageFromHtml(html);
}
