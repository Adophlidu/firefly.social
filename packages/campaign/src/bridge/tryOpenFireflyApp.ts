import { delay } from '@dimensiondev/utils/delay';

/** Branch link that opens the Firefly app, or its store page when it is not installed. */
export const DOWNLOAD_APP_URL = 'https://5euxu.app.link/PHvNiyVemIb';

const eventIdSet = new Set<string>();

let listenerInitialized = false;

function initListener() {
    if (typeof window === 'undefined') return;

    window.addEventListener('pagehide', () => {
        eventIdSet.clear();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            eventIdSet.clear();
        }
    });
}

/**
 * Try to open the Firefly app via deep link. Resolves true when the app was likely opened (the
 * page became hidden), false when it is not installed (the page is still visible after a timeout).
 */
export async function tryOpenFireflyApp(): Promise<boolean> {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return false;
    }

    if (!listenerInitialized) {
        initListener();
        listenerInitialized = true;
    }

    const element = document.createElement('a');
    element.style.display = 'none';
    element.href = DOWNLOAD_APP_URL;

    document.body.appendChild(element);
    element.click();

    const eventId = crypto.randomUUID();
    eventIdSet.add(eventId);

    await delay(3500);

    document.body.removeChild(element);

    // App not installed since the page is still visible
    if (document.visibilityState === 'visible' && eventIdSet.has(eventId)) {
        eventIdSet.delete(eventId);
        return false;
    }

    return true;
}
