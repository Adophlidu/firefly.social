/** Header names redacted from breadcrumbs (PII / secret risk). */
const SENSITIVE_HEADERS = new Set(['authorization', 'cookie', 'set-cookie', 'x-api-key']);

/**
 * Coerce an unknown value to a display string without `String(value)` (which
 * yields "[object Object]" for plain objects). Objects/arrays are JSON-stringified.
 */
function coerceToString(value: unknown): string {
    switch (typeof value) {
        case 'string':
            return value;
        case 'number':
        case 'boolean':
        case 'bigint':
        case 'symbol':
            return value.toString();
        case 'function':
            return 'function';
        case 'object':
            if (value === null) return '';

            try {
                return JSON.stringify(value) ?? '[object]';
            } catch {
                return '[object]';
            }
        default:
            return '';
    }
}

/**
 * Truncate a value to `max` chars, appending "…" when truncated.
 * Non-strings are JSON-stringified (best-effort); nullish values become "".
 */
export function truncateValue(value: unknown, max = 500): string {
    const str = coerceToString(value);
    if (str.length > max) return str.slice(0, max) + '…';
    return str;
}

/**
 * Strip the query string and fragment from a URL — keeps origin+path, drops tokens.
 * Works for both absolute (`https://host/v1/x?token=…`) and relative (`/v1/x?q=…`) URLs.
 */
export function scrubUrl(url: string | undefined | null): string {
    if (!url) return '';
    const idx = url.search(/[?#]/);
    return idx === -1 ? url : url.slice(0, idx);
}

/** Absolute URLs embedded in error text (fetch failures quote the full request URL). */
const ABSOLUTE_URL = /https?:\/\/[^\s"'<>)\]]+/g;
/** Long hex values (0x + ≥40 hex chars): wallet addresses, seeds, signatures, raw transactions. */
const LONG_HEX = /0x[0-9a-fA-F]{40,}/g;

/** JWTs (base64url `{"alg"…` header, payload and optional signature), e.g. an access token in a query key. */
const JWT = /eyJ[\w-]+\.[\w-]+(?:\.[\w-]*)?/g;

/** Replace JWTs with a placeholder. Used for free-form tags and breadcrumbs, where URLs and hex stay intact. */
export function redactTokens(text: string): string {
    return text.replace(JWT, '[REDACTED_JWT]');
}

/** `truncateValue` after redacting tokens, so truncation cannot leave half a token behind. */
export function redactAndTruncate(value: unknown, max = 500): string {
    return truncateValue(redactTokens(coerceToString(value)), max);
}

/**
 * Redact sensitive data from free-form error text (message / stack trace):
 * - strips query strings and fragments from embedded URLs (drops token=…, query=…)
 * - truncates long hex values to a 10-char prefix + [REDACTED] (keeps enough for correlation)
 * - replaces JWTs with [REDACTED_JWT]
 */
export function sanitizeText(text: string | undefined | null): string {
    if (!text) return '';
    return redactTokens(text)
        .replace(ABSOLUTE_URL, (url) => scrubUrl(url))
        .replace(LONG_HEX, (hex) => `${hex.slice(0, 10)}…[REDACTED]`);
}

/** Stringify tag values and redact tokens in them. */
export function sanitizeTags(tags: Record<string, unknown>): Record<string, string> {
    return Object.fromEntries(Object.entries(tags).map(([k, v]) => [k, redactTokens(String(v))]));
}

/** Redact sensitive headers; returns a shallow copy of the safe header values. */
export function scrubHeaders(headers: Record<string, string> | Headers | undefined | null): Record<string, string> {
    if (!headers) return {};
    const out: Record<string, string> = {};
    const entries: Array<[string, string]> =
        headers instanceof Headers ? [...headers.entries()] : Object.entries(headers);
    for (const [k, v] of entries) {
        out[k] = SENSITIVE_HEADERS.has(k.toLowerCase()) ? '[REDACTED]' : v;
    }

    return out;
}
