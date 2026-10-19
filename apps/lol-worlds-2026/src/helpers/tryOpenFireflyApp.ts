import { DOWNLOAD_APP_URL } from '#/constants/index.js';
import { delay } from '#/helpers/delay.js';

const eventIdSet = new Set<string>();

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

let listenerInitialized = false;

/**
 * Try to open Firefly app via deep link.
 * Returns true if the app was likely opened (page became hidden).
 * Returns false if the app was not installed (page still visible after timeout).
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
