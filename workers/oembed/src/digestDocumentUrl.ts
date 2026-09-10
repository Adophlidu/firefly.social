import { fetchWithContext } from '@dimensiondev/workers-shared/helpers/fetchWithContext.js';
import { parseUrl } from '@dimensiondev/workers-shared/helpers/parseUrl.js';
import { unescapeHtmlEntities } from '@dimensiondev/workers-shared/helpers/unescapeHtmlEntities.js';
import { digestImageUrl } from '@dimensiondev/workers-sizeof/digestImageUrl.js';
import type { Context } from 'hono';

import type { LinkDigested, OpenGraph } from '#/types.js';

/**
 * URL patterns to ignore when digesting documents
 * Each pattern should match the full URL (hostname + pathname)
 */
const IGNORED_URL_PATTERNS = [
    // Farcaster channel URLs (format: https://farcaster.xyz/~/c/chain:address)
    // Examples: /~/c/bsc:0x..., /~/c/eth:0x..., /~/c/base:0x...
    {
        hostname: 'farcaster.xyz',
        pathname: /^\/~\/c\/[\w:]+$/,
    },
] as const;

/**
 * Extract OpenGraph and related metadata from HTML using HTMLRewriter (Cloudflare Workers).
 * @param html The HTML string to parse
 * @returns Promise resolving to an object with metadata fields
 */
async function parseOpenGraphMetadata(html: string) {
    const metaKeys = {
        title: ['lens:title', 'og:title', 'twitter:title'],
        description: ['lens:description', 'og:description', 'twitter:description', 'description'],
        site: ['lens:site', 'og:site_name', 'twitter:site'],
        image: ['lens:image', 'og:image', 'twitter:image', 'twitter:image:src'],
        embedUrl: ['lens:player', 'og:video:url', 'og:video:secure_url', 'twitter:player'],
        lensCard: ['lens:card'],
        twitterCard: ['twitter:card'],
    };

    const metaValues = new Map<string, string>();
    let titleTag = '';

    const rewriter = new HTMLRewriter()
        .on('meta', {
            element(el) {
                const name = el.getAttribute('name') || el.getAttribute('property');
                const content = el.getAttribute('content');
                if (!name || !content) return;
                if (!metaValues.has(name)) metaValues.set(name, content);
            },
        })
        .on('title', {
            text(txt: { text: string }) {
                titleTag += txt.text;
            },
        });

    await rewriter.transform(new Response(html)).text();

    const getValue = (keys: readonly string[]) => {
        const value = selectMetadataValue(metaValues, keys);
        return value ? unescapeHtmlEntities(value) : undefined;
    };

    return {
        title: getValue(metaKeys.title),
        description: getValue(metaKeys.description),
        site: getValue(metaKeys.site),
        image: getValue(metaKeys.image),
        embedUrl: getValue(metaKeys.embedUrl),
        lensCard: getValue(metaKeys.lensCard),
        twitterCard: getValue(metaKeys.twitterCard),
        titleTag: titleTag ? unescapeHtmlEntities(titleTag) : undefined,
    };
}

export function selectMetadataValue(metaValues: ReadonlyMap<string, string>, keys: readonly string[]) {
    for (const key of keys) {
        const value = metaValues.get(key);
        if (value) return value;
    }
    return;
}

/**
 * Check if a URL should be ignored based on the IGNORED_URL_PATTERNS
 */
function shouldIgnoreUrl(url: URL): boolean {
    return IGNORED_URL_PATTERNS.some((pattern) => {
        if (url.hostname !== pattern.hostname) return false;
        return pattern.pathname.test(url.pathname);
    });
}

export async function digestDocumentUrl(documentUrl: string, c: Context): Promise<LinkDigested | null> {
    const url = parseUrl(documentUrl);
    if (!url) return null;

    if (shouldIgnoreUrl(url)) return null;

    // Present as a crawler so sites that gate their Open Graph tags behind a
    // known bot UA (e.g. farcaster.xyz) return SSR HTML instead of a JS shell.
    // `keepUserAgent` stops fetchWithContext from forcing the default Firefly UA.
    const response = await fetchWithContext(url, {
        headers: {
            Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
            'User-Agent': 'Twitterbot/1.0',
        },
        keepUserAgent: true,
        context: c,
    });
    if (!response.ok || (response.status >= 500 && response.status < 600)) {
        const text = await response.text();
        console.error(`[oembed] url: ${url}, response status: ${response.status}\n`, text);
        return null;
    }

    const html = await response.text();
    const metadata = await parseOpenGraphMetadata(html);

    const largeTypes = ['summary_large_image', 'player'];
    const isLarge =
        !!(metadata.lensCard && largeTypes.includes(metadata.lensCard)) ||
        !!(metadata.twitterCard && largeTypes.includes(metadata.twitterCard));

    const imageUrl = metadata.image;
    const imageDigested = imageUrl && URL.canParse(imageUrl) ? await digestImageUrl(imageUrl, c) : null;

    const og = {
        type: 'website',
        url: url.href,
        favicon: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(url.href)}&sz=128`,
        title: metadata.title || metadata.titleTag || '',
        description: metadata.description || null,
        site: metadata.site || null,
        isLarge,
        html: null,
        locale: null,
        image:
            imageDigested && imageUrl
                ? {
                      url: imageUrl,
                      width: imageDigested.width,
                      height: imageDigested.height,
                  }
                : null,
    } satisfies OpenGraph;

    return {
        og,
    };
}
