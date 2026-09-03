const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;

export interface ArticleCardTarget {
    id: string;
}

/**
 * Parse an `@firefly/article-card` payload into a lookup target. Identity only —
 * a missing or malformed id → null, so the client renders nothing.
 */
export function parseArticleCardPayload(payload: Record<string, unknown>): ArticleCardTarget | null {
    const { id } = payload;
    if (typeof id !== 'string' || !ID.test(id)) return null;
    return { id };
}

export interface ArticleCardData {
    title: string;
    excerpt?: string;
    cover?: string;
    author: string;
    authorAvatar?: string;
    /** Source platform, title-cased (Mirror, Paragraph, …). */
    platform?: string;
    /** Publish time, ms epoch. */
    timestamp?: number;
    /** firefly.social article page. */
    href: string;
}

const EXCERPT_LENGTH = 200;

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function unwrapFireflyData(body: unknown): unknown {
    if (!isPlainObject(body)) return body;
    if ('data' in body) return body.data;
    return body;
}

function toStr(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

function titleCase(value: string): string {
    return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function shortAddress(value: string): string {
    return /^0x[a-fA-F0-9]{40}$/.test(value) ? `${value.slice(0, 6)}…${value.slice(-4)}` : value;
}

const ENTITIES: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
};

/** Best-effort plain-text excerpt from an HTML or markdown body. */
export function toExcerpt(body: unknown, length = EXCERPT_LENGTH): string | undefined {
    let text = toStr(body);
    if (!text) return undefined;
    text = text
        .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&[a-z#0-9]+;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? ' ')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[*_`>#]+/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\s+([.,!?;:])/g, '$1')
        .trim();
    if (!text) return undefined;
    return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
}

function toTimestamp(value: unknown): number | undefined {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value < 1e12 ? value * 1000 : value;
    }
    if (typeof value === 'string' && value.trim() !== '') {
        if (/^\d+$/.test(value.trim())) {
            const n = Number(value);
            return n < 1e12 ? n * 1000 : n;
        }
        const parsed = Date.parse(value);
        return Number.isNaN(parsed) ? undefined : parsed;
    }
    return undefined;
}

/** Map `/v1/article/contents_by_ids` (`data[0]`) onto the compact card shape. */
export function parseArticleDetail(raw: unknown, id: string, siteUrl: string): ArticleCardData | null {
    const data = unwrapFireflyData(raw);
    const article = Array.isArray(data) ? data.find(isPlainObject) : isPlainObject(data) ? data : undefined;
    if (!article) return null;

    const content = isPlainObject(article.content) ? article.content : {};
    const contents = isPlainObject(article.contents) ? article.contents : {};
    const title = toStr(content.title) || toStr(contents.title);
    if (!title) return null;

    const authorship = isPlainObject(article.authorship) ? article.authorship : {};
    const displayInfo = isPlainObject(article.displayInfo) ? article.displayInfo : {};
    const paragraph = isPlainObject(article.paragraph_raw_data) ? article.paragraph_raw_data : {};

    const author =
        toStr(authorship.displayName) ||
        toStr(authorship.userName) ||
        toStr(displayInfo.fireflyName) ||
        toStr(displayInfo.ensHandle) ||
        shortAddress(toStr(article.owner) || toStr(article.author));

    const articleId = toStr(article.article_id) || id;

    return {
        title,
        excerpt: toExcerpt(content.body || contents.body || paragraph.staticHtml),
        cover: toStr(article.cover_img_url) || undefined,
        author: author || 'Unknown',
        authorAvatar:
            toStr(authorship.avatar) ||
            toStr(displayInfo.fireflyAvatarUrl) ||
            toStr(displayInfo.avatarUrl) ||
            undefined,
        platform: article.platform ? titleCase(toStr(article.platform)) : undefined,
        timestamp: toTimestamp(article.timestamp),
        href: `${siteUrl}/article/${encodeURIComponent(articleId)}`,
    };
}
