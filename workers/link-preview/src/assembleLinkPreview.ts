import type { LinkPreview, ScrapedLinkMetadata } from '#/types.js';

export const TITLE_MAX_CHARS = 180;
export const DESCRIPTION_MAX_CHARS = 240;

const WWW = /^www\./i;
const WHITESPACE = /\s+/g;
const TRAILING_PUNCT = /[\s.,;:–—-]+$/;

export function stripWww(host: string): string {
    return host.replace(WWW, '');
}

export function collapseWhitespace(text: string): string {
    return text.replace(WHITESPACE, ' ').trim();
}

export function truncateText(text: string, maxChars: number): string {
    if (text.length <= maxChars) return text;
    const sliced = text.slice(0, maxChars);
    const lastSpace = sliced.lastIndexOf(' ');
    const cut = lastSpace >= maxChars * 0.6 ? sliced.slice(0, lastSpace) : sliced;
    return `${cut.replace(TRAILING_PUNCT, '')}…`;
}

function firstNonEmpty(values: Array<string | undefined>): string {
    for (const value of values) {
        if (value === undefined) continue;
        const collapsed = collapseWhitespace(value);
        if (collapsed !== '') return collapsed;
    }
    return '';
}

/**
 * Turn scraped HTML metadata into the hover-card payload. Title prefers
 * Open Graph / Twitter / `<title>` / first heading; description prefers
 * meta tags and falls back to the leading body text.
 */
export function assembleLinkPreview(url: URL, scraped: ScrapedLinkMetadata): LinkPreview {
    const host = stripWww(url.hostname);
    const title = truncateText(
        firstNonEmpty([scraped.ogTitle, scraped.twitterTitle, scraped.titleTag, scraped.heading]),
        TITLE_MAX_CHARS,
    );
    const rawDescription = firstNonEmpty([
        scraped.ogDescription,
        scraped.twitterDescription,
        scraped.metaDescription,
        scraped.bodyText,
    ]);
    const description =
        rawDescription !== '' && rawDescription !== title
            ? truncateText(rawDescription, DESCRIPTION_MAX_CHARS)
            : '';

    return {
        url: url.href,
        host,
        title,
        description,
    };
}
