import type { Article } from '#/providers/types/Article.js';

/** Drop redundant/heavy fields before passing article data through the RSC client boundary. */
export function compactArticleForPageTransfer(article: Article): Article {
    return {
        ...article,
        json: undefined,
        customPayload: undefined,
    };
}
