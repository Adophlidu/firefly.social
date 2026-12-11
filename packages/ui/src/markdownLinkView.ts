const WWW = /^www\./i;
const DOMAIN_LIKE = /^(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}$/i;
const NUMERIC_CITE = /^\[?\d+\]?$/;

export interface MarkdownLinkView {
    hostname: string;
    /**
     * Favicon pill for allowlisted HTTP(S) links (ChatGPT-style). Always true
     * for those links; numbered search citations use `cite` on top.
     */
    chip: boolean;
    /**
     * Numbered footnote mark. A numeric label plus a title (search citations)
     * shows the number, not the hostname.
     */
    cite?: boolean;
    /** Text inside the pill: descriptive label when authored, otherwise hostname. */
    chipLabel: string;
    previewTitle: string;
    previewDescription?: string;
    previewHost: string;
}

function stripWww(host: string): string {
    return host.replace(WWW, '');
}

function isChipLabel(label: string, href: string, hostname: string): boolean {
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
 * How one allowlisted HTTP(S) markdown link should render. Mailto and other
 * schemes return null so the caller keeps a plain anchor. Same-document
 * fragments with a numeric label and title are search-citation marks.
 */
export function markdownLinkView(href: string, label: string, title = ''): MarkdownLinkView | null {
    const trimmed = label.trim();
    const attrTitle = title.trim();
    const citeLabel = NUMERIC_CITE.test(trimmed) && attrTitle !== '';
    const citeChipLabel = trimmed.replace(/[[\]]/g, '');

    if (href.startsWith('#') && citeLabel) {
        return {
            hostname: '',
            chip: true,
            cite: true,
            chipLabel: citeChipLabel,
            previewTitle: attrTitle,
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

    if (citeLabel) {
        return {
            hostname,
            chip: true,
            cite: true,
            chipLabel: citeChipLabel,
            previewTitle: attrTitle,
            previewHost: hostname,
        };
    }

    const hostAsLabel = isChipLabel(trimmed, href, hostname);
    const chipLabel = hostAsLabel || trimmed === '' ? hostname : trimmed;
    const slugTitle = titleFromPath(url.pathname);
    const previewTitle = attrTitle || (!hostAsLabel && trimmed ? trimmed : '') || slugTitle || hostname;

    let previewDescription: string | undefined;
    if (previewTitle === hostname) {
        const path = `${url.pathname}${url.search}`;
        previewDescription = path !== '/' && path !== '' ? href : undefined;
    }

    return {
        hostname,
        chip: true,
        chipLabel,
        previewTitle,
        previewDescription,
        previewHost: hostname,
    };
}

/** Google's favicon CDN keyed by hostname. Empty host (fragment cites) has none. */
export function chipFaviconUrl(hostname: string): string | undefined {
    if (hostname === '') return undefined;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=32`;
}
