import { parseUrl } from '@dimensiondev/workers-shared/helpers/parseUrl.js';
import { unescapeHtmlEntities } from '@dimensiondev/workers-shared/helpers/unescapeHtmlEntities.js';

import { assembleLinkPreview } from '#/assembleLinkPreview.js';
import type { LinkPreview, ScrapedLinkMetadata } from '#/types.js';

const FETCH_TIMEOUT_MS = 10_000;
const MAX_HTML_BYTES = 512 * 1024;
const BODY_COLLECT_MAX = 400;

/** Pathnames that are never HTML documents — skip the fetch. */
const BINARY_PATH =
    /\.(?:7z|avi|bin|bmp|css|csv|dmg|doc|docx|exe|gif|gz|ico|iso|jpeg|jpg|js|json|m4a|mkv|mov|mp3|mp4|ogg|otf|pdf|png|ppt|pptx|rar|svg|tar|tgz|ttf|wasm|wav|webm|webp|woff2?|xls|xlsx|xml|zip)$/i;

const TITLE_META = ['og:title', 'twitter:title', 'lens:title'];
const DESCRIPTION_META = ['og:description', 'twitter:description', 'lens:description', 'description'];

function isHtmlContentType(contentType: string): boolean {
    if (contentType === '') return true;
    return contentType.includes('html') || contentType.includes('xml');
}

function shouldSkipFetch(url: URL): boolean {
    const last = url.pathname.split('/').filter(Boolean).at(-1) ?? '';
    return BINARY_PATH.test(last);
}

async function readLimitedText(response: Response, maxBytes: number): Promise<string> {
    const body = response.body;
    if (!body) return '';

    const reader = body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;

    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            if (!value) continue;
            chunks.push(value);
            received += value.byteLength;
            if (received >= maxBytes) break;
        }
    } finally {
        await reader.cancel();
    }

    const merged = new Uint8Array(Math.min(received, maxBytes));
    let offset = 0;
    for (const chunk of chunks) {
        if (offset >= merged.length) break;
        const slice = chunk.subarray(0, merged.length - offset);
        merged.set(slice, offset);
        offset += slice.byteLength;
    }

    return new TextDecoder('utf-8', { fatal: false }).decode(merged);
}

function takeMeta(metadata: ScrapedLinkMetadata, name: string, content: string) {
    if (metadata.ogTitle === undefined && (name === 'og:title' || name === 'lens:title')) {
        metadata.ogTitle = content;
    }
    if (metadata.twitterTitle === undefined && name === 'twitter:title') {
        metadata.twitterTitle = content;
    }
    if (metadata.ogDescription === undefined && (name === 'og:description' || name === 'lens:description')) {
        metadata.ogDescription = content;
    }
    if (metadata.twitterDescription === undefined && name === 'twitter:description') {
        metadata.twitterDescription = content;
    }
    if (metadata.metaDescription === undefined && name === 'description') {
        metadata.metaDescription = content;
    }
}

async function scrapeHtml(html: string): Promise<ScrapedLinkMetadata> {
    const metadata: ScrapedLinkMetadata = { bodyText: '' };
    const skip = { n: 0 };

    const rewriter = new HTMLRewriter()
        .on('meta', {
            element(el) {
                const name = (el.getAttribute('property') || el.getAttribute('name') || '').toLowerCase();
                const content = el.getAttribute('content');
                if (!name || !content) return;
                if (TITLE_META.includes(name) || DESCRIPTION_META.includes(name)) {
                    takeMeta(metadata, name, content);
                }
            },
        })
        .on('title', {
            text(txt) {
                metadata.titleTag = (metadata.titleTag ?? '') + txt.text;
            },
        })
        .on('h1', {
            text(txt) {
                if ((metadata.heading?.length ?? 0) >= 120) return;
                metadata.heading = (metadata.heading ?? '') + txt.text;
            },
        })
        .on('script, style, noscript, svg, nav, header, footer', {
            element(el) {
                skip.n += 1;
                el.onEndTag(() => {
                    skip.n -= 1;
                });
            },
        })
        .on('p', {
            text(txt) {
                if (skip.n > 0) return;
                const current = metadata.bodyText ?? '';
                if (current.length >= BODY_COLLECT_MAX) return;
                metadata.bodyText = current + txt.text;
            },
        });

    await rewriter.transform(new Response(html)).text();

    return Object.fromEntries(
        Object.entries(metadata).map(([key, value]) => [
            key,
            typeof value === 'string' ? unescapeHtmlEntities(value) : value,
        ]),
    ) as ScrapedLinkMetadata;
}

/**
 * Fetch a URL and extract title + leading text for a hover preview.
 * Uses Twitterbot so sites that gate Open Graph on crawler UA still respond.
 * Does not go through `fetchWithContext` — that helper is for Firefly API
 * calls and would forward inbound headers / a JSON content-type to the
 * target page.
 */
export async function digestLinkPreview(documentUrl: string): Promise<LinkPreview | null> {
    const url = parseUrl(documentUrl);
    if (!url) return null;
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

    if (shouldSkipFetch(url)) return assembleLinkPreview(url, {});

    let response: Response;
    try {
        response = await fetch(url, {
            headers: {
                Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
                'User-Agent': 'Twitterbot/1.0',
            },
            redirect: 'follow',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
    } catch (error) {
        console.error(`[link-preview] fetch failed url: ${url.href}`, error);
        return null;
    }

    if (!response.ok) {
        console.error(`[link-preview] url: ${url.href}, status: ${response.status}`);
        return null;
    }

    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    if (!isHtmlContentType(contentType)) return assembleLinkPreview(url, {});

    const html = await readLimitedText(response, MAX_HTML_BYTES);
    if (html === '') return assembleLinkPreview(url, {});

    const scraped = await scrapeHtml(html);
    return assembleLinkPreview(url, scraped);
}
