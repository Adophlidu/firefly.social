/** Real demo avatars via Firefly's stamp service — deterministic per handle, so
 *  catalog demos read cleanly without bundling image assets. Falls back to a
 *  generated gradient for handles it can't resolve. */
export function demoAvatarURL(handle: string, size = 160): string {
    return `https://stamp.firefly.land/avatar/${handle}?s=${size}`;
}
