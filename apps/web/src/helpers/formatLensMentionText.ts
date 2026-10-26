/**
 * The Lens post-content text that mentions an account by handle, or null when it can't be written.
 * Lens tracks `@lens/<localName>` for the global namespace only; a custom-namespace account must be
 * written as `@<namespaceAddress>/<accountAddress>`, which a handle alone can't produce.
 * @see https://lens.xyz/docs/protocol/best-practices/mentions
 *
 * @param handle - a global local name (`foo`) or a full handle (`lens/foo`, `smol/foo`)
 */
export function formatLensMentionText(handle: string) {
    if (!handle.includes('/')) return `@lens/${handle}`;
    if (handle.startsWith('lens/')) return `@${handle}`;
    return null;
}
