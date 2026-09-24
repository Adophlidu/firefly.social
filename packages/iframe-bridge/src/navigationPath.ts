/**
 * Whether a NAVIGATE `path` stays on the host's own origin: a single leading slash and nothing
 * a browser would read as a scheme or a host (`//evil`, `/\evil`, `javascript:`).
 */
export function isSameOriginPath(path: unknown): path is string {
    if (typeof path !== 'string' || !path.startsWith('/')) return false;
    if (path.startsWith('//') || path.startsWith('/\\')) return false;

    try {
        return new URL(path, 'https://host.invalid').origin === 'https://host.invalid';
    } catch {
        return false;
    }
}

/** Whether an external NAVIGATE target is a plain web URL, so `window.open` never runs a scheme. */
export function isHttpUrl(url: unknown): url is string {
    if (typeof url !== 'string') return false;

    try {
        const { protocol } = new URL(url);
        return protocol === 'https:' || protocol === 'http:';
    } catch {
        return false;
    }
}
