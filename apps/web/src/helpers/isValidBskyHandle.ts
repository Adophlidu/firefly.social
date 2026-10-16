// https://atproto.com/specs/handle#handle-identifier-syntax
const BSKY_HANDLE_REGEXP = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;

/** Syntax check only; resolveHandle rejects anything else with a 400. */
export function isValidBskyHandle(handle: string) {
    return handle.length <= 253 && BSKY_HANDLE_REGEXP.test(handle);
}
