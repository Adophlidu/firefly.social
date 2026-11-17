export function isEmbedded() {
    if (typeof window === 'undefined') return false;

    try {
        return window.self !== window.top;
    } catch {
        return true;
    }
}
