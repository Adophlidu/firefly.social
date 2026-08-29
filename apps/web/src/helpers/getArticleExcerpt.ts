import { getArticleHtmlContent } from '#/helpers/getArticleHtmlContent.js';
import { unescapeEscapedMarkdownStrong } from '#/helpers/unescapeEscapedMarkdownStrong.js';
import type { Article } from '#/providers/types/Article.js';

export type ArticleExcerptSource = Pick<Article, 'platform' | 'content' | 'htmlContent' | 'title'>;

const HTML_TAG_REGEX = /<\/?[a-z][\s\S]*>/i;
const LEFTOVER_HEADING_MARKER_REGEX = /(\*{2})?#{1,6}\s+/g;
const LEFTOVER_LIST_MARKER_REGEX = /(^|\s)(?:[-+]|\d+\.|\*)\s+/g;
const LEFTOVER_QUOTE_MARKER_REGEX = /(^|\s)>\s+/g;

function decodeBasicHtmlEntities(text: string) {
    return text
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#(?:39|x27);/gi, "'");
}

function collapseWhitespace(text: string) {
    return text.replace(/\s+/g, ' ').trim();
}

function escapeRegExp(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function looksLikeHtml(content: string) {
    return HTML_TAG_REGEX.test(content);
}

/** Keep a bit of inline markdown so the preview can still bold/italicize HTML bodies. */
export function htmlToFlattenedMarkdown(html: string) {
    const markdown = html
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<img\b[^>]*>/gi, ' ')
        .replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi, '**$1** ')
        .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, '**$2**')
        .replace(/<(em|i)>([\s\S]*?)<\/\1>/gi, '*$2*')
        .replace(/<code>([\s\S]*?)<\/code>/gi, '`$1`')
        .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, '$1')
        .replace(/<\/(?:p|div|li|blockquote|tr|ul|ol)>/gi, ' ')
        .replace(/<[^>]*>/g, ' ');

    return collapseWhitespace(decodeBasicHtmlEntities(markdown));
}

function stripMarkdownSyntax(text: string) {
    return text
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/`{1,3}([^`]+)`{1,3}/g, '$1')
        .replace(/(\*\*|__)(.*?)\1/g, '$2')
        .replace(/(\*|_)(.*?)\1/g, '$2')
        .replace(/^>\s+/gm, '')
        .replace(/^[-*+]\s+/gm, '')
        .replace(/^\d+\.\s+/gm, '');
}

function dropLeadingTitle(text: string, title: string) {
    if (!title) return text;
    const escaped = escapeRegExp(title);
    return text.replace(new RegExp(`^(?:#{1,6}\\s*|\\*{2})?${escaped}(?:\\*{2})?\\s*`), '').trim();
}

function truncateText(text: string, maxLength?: number) {
    if (maxLength === undefined || text.length <= maxLength) return text;
    return text.slice(0, maxLength).trimEnd();
}

function markdownSource(raw: string) {
    const source = looksLikeHtml(raw) ? htmlToFlattenedMarkdown(raw) : raw;
    return unescapeEscapedMarkdownStrong(source);
}

/** Flatten leftover block markdown so an inline preview can still parse emphasis. */
export function normalizeInlineMarkdown(text: string) {
    return collapseWhitespace(
        text
            .replace(LEFTOVER_HEADING_MARKER_REGEX, '$1')
            .replace(LEFTOVER_LIST_MARKER_REGEX, '$1')
            .replace(LEFTOVER_QUOTE_MARKER_REGEX, '$1'),
    );
}

export function getArticlePlainText(article: Pick<Article, 'platform' | 'content' | 'htmlContent'>) {
    return collapseWhitespace(stripMarkdownSyntax(markdownSource(getArticleHtmlContent(article))));
}

/** Body text for previews; empty when the article is only a title. */
export function getArticleExcerpt(article: ArticleExcerptSource, maxLength?: number) {
    const plainText = getArticlePlainText(article);
    if (!plainText) return '';

    const title = article.title.trim();
    if (plainText === title) return '';

    const excerpt = plainText.startsWith(title) ? plainText.slice(title.length).trim() : plainText;
    return truncateText(excerpt, maxLength);
}

/** Markdown source for the inline timeline preview. HTML bodies are flattened first. */
export function getArticlePreviewContent(article: ArticleExcerptSource, maxLength?: number) {
    const raw = getArticleHtmlContent(article).trim();
    if (!raw) return '';

    const markdown = normalizeInlineMarkdown(markdownSource(raw));
    const excerpt = dropLeadingTitle(markdown, article.title.trim());
    return truncateText(excerpt, maxLength);
}
