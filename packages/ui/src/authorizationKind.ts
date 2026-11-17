/** eve's resume-callback route; a bind card carries it as data, never as a page. */
const RESUME_CALLBACK_PATH = /^\/eve\/v1\/connections\/[^/]+\/callback\//;

/**
 * Which affordance an `authorization` part's challenge url calls for: `credential`
 * opens the app's own key form (the url is the parked turn's resume callback),
 * `link` opens the provider's consent page in a new tab, `none` shows no button.
 * Decided by the url, not by `name`: connector cards carry a `name` too.
 */
export function authorizationKind(url: string | undefined): 'credential' | 'link' | 'none' {
    if (!url) return 'none';
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return 'none';
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return 'none';
    return RESUME_CALLBACK_PATH.test(parsed.pathname) ? 'credential' : 'link';
}
