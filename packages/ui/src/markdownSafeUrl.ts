/**
 * Allowlist for assistant-authored link/image destinations. Relative URLs and
 * non-http(s)/mailto schemes are rejected so they never become live anchors.
 */
export function sanitizeUrl(url: string): string {
    try {
        switch (new URL(url).protocol) {
            case 'http:':
            case 'https:':
            case 'mailto:':
                return url;
            default:
                return '';
        }
    } catch {
        return '';
    }
}

/** Absolute HTTP(S) only — Markdown images never load local or exotic schemes. */
export function remoteImageUrl(url: string): string | undefined {
    try {
        const protocol = new URL(url).protocol;
        return protocol === 'http:' || protocol === 'https:' ? url : undefined;
    } catch {
        return undefined;
    }
}

/**
 * The complete inline-code value when it is exactly an absolute HTTP(S) URL
 * (no surrounding whitespace); anything else stays inert code.
 */
export function inlineCodeHttpUrl(value: string): string | undefined {
    if (value.trim() !== value) return undefined;
    return remoteImageUrl(value);
}
