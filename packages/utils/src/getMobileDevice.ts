interface LegacyMobileWindow extends Window {
    opera: string;
    MSStream: unknown;
}

const w = globalThis.window as unknown as LegacyMobileWindow;
const n = globalThis.navigator;

/**
 * Determine the mobile operating system.
 */
export function getMobileDevice() {
    if (!w || !n) return 'unknown';

    const userAgent = n.userAgent || n.vendor || w.opera;

    // Windows Phone must come first because its UA also contains "Android"
    if (/windows phone/i.test(userAgent)) {
        return 'Windows Phone';
    }

    if (/android/i.test(userAgent)) {
        return 'Android';
    }

    // iOS detection from: http://stackoverflow.com/a/9039885/177710
    if (/iPad|iPhone|iPod/.test(userAgent) && !w.MSStream) {
        return 'iOS';
    }

    return 'unknown';
}
