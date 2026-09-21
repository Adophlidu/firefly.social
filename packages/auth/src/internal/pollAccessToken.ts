import type { FireflyAuthClient } from '#/FireflyAuthClient.js';

/** Waits between checks; the last one repeats. Quick at first (a host that was not ready), then cheap. */
export const POLL_DELAYS_MS = [1000, 2000, 4000, 8000, 16000, 30000];

/**
 * Ask `client` for an access token until there is one, then report it to `onToken` and stop. Meant
 * for a page that came up before a session was readable: the native host was not ready yet, or the
 * user signed in somewhere else. Coming back to the page checks right away instead of waiting out
 * the delay. Returns a function that stops it.
 */
export function pollAccessToken(
    client: Pick<FireflyAuthClient, 'getAccessToken'>,
    onToken: (token: string) => void,
): () => void {
    let stopped = false;
    let checking = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = () => {
        timer = setTimeout(check, POLL_DELAYS_MS[Math.min(attempt, POLL_DELAYS_MS.length - 1)]);
        attempt += 1;
    };

    const check = async () => {
        clearTimeout(timer);
        if (stopped || checking) return;
        checking = true;

        let token: string | null = null;
        try {
            token = await client.getAccessToken();
        } catch {
            // A failed read is the same as no session yet: try again later.
        }
        checking = false;

        if (stopped) return;
        if (token) onToken(token);
        else schedule();
    };

    const onVisible = () => {
        if (document.visibilityState !== 'visible' || checking) return;
        attempt = 0;
        void check();
    };

    schedule();
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);

    return () => {
        stopped = true;
        clearTimeout(timer);
        if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
    };
}
