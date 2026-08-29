import { parseHtml } from '#/libs/parseHtml.js';

function normalizeImageUrl(url: string) {
    try {
        const parsed = new URL(url);
        return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    } catch {
        return url.split('?')[0] ?? url;
    }
}

function isSameImageUrl(left: string, right: string) {
    const normalizedLeft = normalizeImageUrl(left);
    const normalizedRight = normalizeImageUrl(right);
    return (
        normalizedLeft === normalizedRight ||
        normalizedLeft.startsWith(normalizedRight) ||
        normalizedRight.startsWith(normalizedLeft)
    );
}

function isLeadingSpacer(element: Element) {
    if (element.tagName !== 'P') return false;
    const text = (element.textContent ?? '').replace(/\u00a0/g, '').trim();
    if (text) return false;
    return [...element.children].every((child) => child.tagName === 'BR');
}

function findLeadingImage(root: Element, coverUrl?: string) {
    let element = root.firstElementChild;
    while (element) {
        if (isLeadingSpacer(element)) {
            element = element.nextElementSibling;
            continue;
        }

        const image = element.tagName === 'IMG' ? element : element.querySelector('img');
        if ((element.tagName === 'FIGURE' || element.tagName === 'IMG') && image) {
            const src = image.getAttribute('src');
            if (!src) return null;
            if (!coverUrl || isSameImageUrl(src, coverUrl)) return image;
        }
        return null;
    }

    return null;
}

function articleHtmlRoot(html: string) {
    const document = parseHtml(`<div data-ff-root="1">${html}</div>`);
    return document.querySelector('[data-ff-root="1"]');
}

export function isSameArticleImageUrl(left: string, right: string) {
    return isSameImageUrl(left, right);
}

/** First image only when it leads the article (empty Matters spacers ignored). */
export function extractLeadingImageFromHtml(html: string): string | null {
    if (!html) return null;
    const root = articleHtmlRoot(html);
    if (!root) return null;
    return findLeadingImage(root)?.getAttribute('src') ?? null;
}

function findFirstMatchingImage(root: Element, coverUrl: string) {
    for (const image of root.querySelectorAll('img')) {
        const src = image.getAttribute('src');
        if (src && isSameImageUrl(src, coverUrl)) return image;
    }

    return null;
}

/** Hide the first body image that was already used as the hero. */
export function omitLeadingArticleCoverImage(html: string, coverUrl: string | null | undefined) {
    if (!html || !coverUrl) return html;

    const root = articleHtmlRoot(html);
    if (!root) return html;

    const image = findLeadingImage(root, coverUrl) ?? findFirstMatchingImage(root, coverUrl);
    if (!image) return html;

    const removable = image.closest('figure') ?? image;
    removable.remove();

    while (root.firstElementChild && isLeadingSpacer(root.firstElementChild)) {
        root.firstElementChild.remove();
    }

    return root.innerHTML;
}
