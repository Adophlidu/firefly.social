import { extractFirstImageFromHtml } from '#/helpers/extractFirstImageFromHtml.js';
import { extractLeadingImageFromHtml, isSameArticleImageUrl } from '#/helpers/omitLeadingArticleCoverImage.js';

/**
 * Matters often reuses the first body image as cover_img_url. Only promote it to
 * the hero when that image actually leads the article; otherwise the card repeats it.
 */
export function resolveMattersCoverUrl(html: string | undefined, coverUrl: string | null | undefined) {
    if (html) {
        const leading = extractLeadingImageFromHtml(html);
        if (leading) return coverUrl && isSameArticleImageUrl(coverUrl, leading) ? coverUrl : leading;

        if (coverUrl) {
            const first = extractFirstImageFromHtml(html);
            if (first && isSameArticleImageUrl(coverUrl, first)) return null;
        }
    }

    return coverUrl ?? null;
}
