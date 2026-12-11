const WWW = /^www\./i;
const DOMAIN_LIKE = /^(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}$/i;
const NUMERIC_CITE = /^\[?\d+\]?$/;

export interface MarkdownLinkView {
    hostname: string;
    /** The link text, or the hostname when the text is just the URL or host. */
    chipLabel: string;
    /** Page URL used for favicon V2 when available. */
    faviconUrl?: string;
    previewTitle: string;
    previewDescription?: string;
    previewHost: string;
}

function stripWww(host: string): string {
    return host.replace(WWW, '');
}

function isHostLikeLabel(label: string, href: string, hostname: string): boolean {
    if (label === '') return true;
    if (NUMERIC_CITE.test(label)) return true;
    const compact = label.replace(/\/$/, '');
    const hrefCompact = href.replace(/\/$/, '');
    if (compact === href || compact === hrefCompact) return true;

    try {
        const asUrl = new URL(label);
        if (asUrl.protocol === 'http:' || asUrl.protocol === 'https:') {
            if (stripWww(asUrl.hostname) === hostname) return true;
        }
    } catch {
        // Label is not an absolute URL — keep checking host/domain shapes.
    }

    const withoutWww = stripWww(label);
    if (withoutWww === hostname) return true;
    return DOMAIN_LIKE.test(label);
}

/** Last path segment as a readable title when it looks like an article slug. */
function titleFromPath(pathname: string): string | undefined {
    const raw = pathname.split('/').filter(Boolean).at(-1);
    if (raw === undefined) return undefined;
    const segment = raw.replace(/\.[a-z0-9]{1,8}$/i, '');
    if (!segment.includes('-') && !segment.includes('_')) return undefined;
    const words = segment.split(/[-_]+/).filter(Boolean);
    if (words.length < 3) return undefined;
    if (words.every((word) => /^\d+$/.test(word))) return undefined;
    return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

/**
 * How one allowlisted HTTP(S) body link should render and preview. Mailto and
 * other schemes return null so the caller keeps a plain anchor.
 */
export function markdownLinkView(href: string, label: string, title = ''): MarkdownLinkView | null {
    const trimmed = label.trim();
    const attrTitle = title.trim();

    let url: URL;
    try {
        url = new URL(href);
    } catch {
        return null;
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

    const hostname = stripWww(url.hostname);
    if (hostname === '') return null;

    const hostAsLabel = isHostLikeLabel(trimmed, href, hostname);
    const slugTitle = titleFromPath(url.pathname);
    const previewTitle = attrTitle || (!hostAsLabel && trimmed ? trimmed : '') || slugTitle || hostname;

    let previewDescription: string | undefined;
    if (previewTitle === hostname) {
        const path = `${url.pathname}${url.search}`;
        previewDescription = path !== '/' && path !== '' ? href : undefined;
    }

    // Body links stay plain text — citations are `remarkCitations`' job, never inferred here.
    return {
        hostname,
        chipLabel: hostAsLabel || trimmed === '' ? hostname : trimmed,
        faviconUrl: url.href,
        previewTitle,
        previewDescription,
        previewHost: hostname,
    };
}

/** Origin URL for Favicon V2 when only a hostname is known. */
export function faviconPageUrl(hostnameOrUrl: string): string | undefined {
    if (hostnameOrUrl === '') return undefined;
    try {
        if (hostnameOrUrl.includes('://')) {
            const parsed = new URL(hostnameOrUrl);
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined;
            return `${parsed.origin}/`;
        }
        return `https://${stripWww(hostnameOrUrl)}/`;
    } catch {
        return undefined;
    }
}

/**
 * Ordered favicon candidates: Google Favicon V2 (ChatGPT), then legacy s2.
 * Empty host / unusable URL returns an empty list.
 */
export function chipFaviconCandidates(hostnameOrUrl: string): string[] {
    const page = faviconPageUrl(hostnameOrUrl);
    if (!page) return [];
    let hostname = '';
    try {
        hostname = stripWww(new URL(page).hostname);
    } catch {
        return [];
    }
    if (hostname === '') return [];
    return [
        `https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(page)}&size=32&drop_404_icon=true`,
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=32`,
    ];
}

/** Primary favicon URL (V2). Prefer {@link chipFaviconCandidates} for loading. */
export function chipFaviconUrl(hostnameOrUrl: string): string | undefined {
    return chipFaviconCandidates(hostnameOrUrl)[0];
}
