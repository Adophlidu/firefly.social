const WWW = /^www\./i;
const DOMAIN_LIKE = /^(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}$/i;
const NUMERIC_CITE = /^\[?\d+\]?$/;
const EXTRA_COUNT = /\|\+(\d+)$/;
/** Title prefix written by `rewriteSearchCitations` so capsules are not mistaken for body links. */
export const CITE_TITLE_PREFIX = 'cite:';

export interface MarkdownLinkView {
    hostname: string;
    /**
     * Compact pill chrome. True only for search/footnote citation capsules —
     * ordinary body links stay plain text.
     */
    chip: boolean;
    /**
     * Citation capsule (favicon + hostname). Numbered GFM / fragment footnotes
     * without a host stay a compact mark.
     */
    cite?: boolean;
    /** Hostname (or number) shown inside a citation capsule. */
    chipLabel: string;
    /** Extra sources in the same cite token (`+N` badge). */
    extraCount?: number;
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

function parseExtraCount(label: string): { hostLabel: string; extraCount: number } {
    const match = EXTRA_COUNT.exec(label);
    if (!match) return { hostLabel: label, extraCount: 0 };
    return { hostLabel: label.slice(0, match.index), extraCount: Number(match[1]) };
}

function parseCiteTitle(title: string): { isCite: boolean; previewTitle: string } {
    if (title.startsWith(CITE_TITLE_PREFIX)) {
        return { isCite: true, previewTitle: title.slice(CITE_TITLE_PREFIX.length).trim() };
    }
    return { isCite: false, previewTitle: title };
}

/**
 * How one allowlisted HTTP(S) markdown link should render. Mailto and other
 * schemes return null so the caller keeps a plain anchor. Same-document
 * fragments with a numeric label and title are search-citation marks.
 */
export function markdownLinkView(href: string, label: string, title = ''): MarkdownLinkView | null {
    const trimmed = label.trim();
    const attrTitle = title.trim();
    const { isCite: citeFromTitle, previewTitle: citePreview } = parseCiteTitle(attrTitle);
    const numericCite = NUMERIC_CITE.test(trimmed) && attrTitle !== '' && !citeFromTitle;
    const chipLabelRaw = trimmed.replace(/[[\]]/g, '');
    const { hostLabel, extraCount } = parseExtraCount(chipLabelRaw);

    if (href.startsWith('#') && (citeFromTitle || numericCite)) {
        return {
            hostname: '',
            chip: true,
            cite: true,
            chipLabel: hostLabel || chipLabelRaw,
            ...(extraCount > 0 ? { extraCount } : {}),
            previewTitle: citeFromTitle ? citePreview || hostLabel : attrTitle,
            previewHost: '',
        };
    }

    let url: URL;
    try {
        url = new URL(href);
    } catch {
        return null;
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

    const hostname = stripWww(url.hostname);
    if (hostname === '') return null;

    if (citeFromTitle || numericCite) {
        const chipLabel = citeFromTitle ? hostLabel || hostname : chipLabelRaw;
        return {
            hostname,
            chip: true,
            cite: true,
            chipLabel,
            ...(extraCount > 0 ? { extraCount } : {}),
            faviconUrl: url.href,
            previewTitle: citeFromTitle ? citePreview || hostname : attrTitle,
            previewHost: hostname,
        };
    }

    const hostAsLabel = isHostLikeLabel(trimmed, href, hostname);
    const slugTitle = titleFromPath(url.pathname);
    const previewTitle = attrTitle || (!hostAsLabel && trimmed ? trimmed : '') || slugTitle || hostname;

    let previewDescription: string | undefined;
    if (previewTitle === hostname) {
        const path = `${url.pathname}${url.search}`;
        previewDescription = path !== '/' && path !== '' ? href : undefined;
    }

    // Body links stay plain text — no favicon pill in the prose.
    return {
        hostname,
        chip: false,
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
