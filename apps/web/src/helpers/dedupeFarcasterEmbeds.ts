import { normalizeUrl } from '@dimensiondev/utils/normalizeUrl';
import { uniqBy } from 'lodash-es';

/**
 * Canonical dedupe key for a Farcaster embed URL.
 *
 * The same link can reach the embed list in two spellings: raw from the post
 * text (e.g. `foo|bar`, extracted by URL_REGEX) and percent-encoded from the
 * OpenGraph worker, which round-trips the link through `new URL(...)` and
 * encodes reserved path characters (`foo%7Cbar`). Without a shared key the two
 * spellings survive dedupe and Farcaster renders a preview card for each.
 *
 * Normalizing and then decoding percent-encoding collapses `|`, `%7C` and `%7c`
 * (and other reserved chars) to one key, regardless of whether `new URL` encodes
 * a given character in the current runtime.
 */
export function resolveEmbedDedupeKey(url: string): string {
    if (!url) return '';

    let normalized = url;
    try {
        normalized = normalizeUrl(url);
    } catch {
        // not a parseable URL — fall back to the raw input
    }

    try {
        normalized = decodeURIComponent(normalized);
    } catch {
        // malformed percent sequence — keep what we have
    }

    return normalized.toLowerCase();
}

/** Drop embeds that point at the same URL once encoding differences are normalized. */
export function dedupeFarcasterEmbeds<T extends { url: string }>(embeds: T[]): T[] {
    return uniqBy(embeds, (embed) => resolveEmbedDedupeKey(embed.url));
}
