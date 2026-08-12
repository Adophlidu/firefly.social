interface ParseUrlOptions {
    autoFixProtocol?: boolean;
}

/**
 * Prepends `https://` when the string has no http(s) scheme.
 * Unlike `parseUrl`, this always returns a string and does not validate the URL.
 */
export function fixUrlProtocol(url: string) {
    if (url.match(/^https?:\/\//)) {
        return url;
    }
    return `https://${url}`;
}

/**
 * Parses the input URL string and returns a URL object.
 * If the input URL is invalid, it tries prepending "https://" and parses again.
 * Returns null if the URL is still invalid after the modification.
 *
 * @param {string} url - The URL string to be parsed.
 * @returns {URL | null} - The parsed URL object or null if parsing fails.
 */
export function parseUrl(url: string, { autoFixProtocol = true }: ParseUrlOptions = {}) {
    if (URL.canParse(url)) return new URL(url);
    if (autoFixProtocol && URL.canParse(`https://${url}`)) return new URL(`https://${url}`);
    return null;
}
