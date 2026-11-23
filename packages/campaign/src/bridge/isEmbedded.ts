/** True inside an iframe (the firefly.social embed); a cross-origin parent counts as embedded. */
export function isEmbedded() {
    if (typeof window === 'undefined') return false;

    try {
        return window.self !== window.top;
    } catch {
        return true;
    }
}
