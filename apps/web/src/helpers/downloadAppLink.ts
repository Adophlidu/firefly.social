import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

/** Branch quick link that sends a phone to the App Store or Google Play. */
const DOWNLOAD_APP_URL = 'https://5euxu.app.link/PHvNiyVemIb';

/**
 * The download link for the page a signed-out visitor is on (#11603): the Branch quick
 * link carrying that page's canonical URL in `$deeplink_path`, so a download started from
 * a profile can still land on the same profile in the app.
 */
export function buildDownloadAppLink(path: string) {
    const target = new URL(path, SITE_URL_OFFICIAL);
    return `${DOWNLOAD_APP_URL}?$deeplink_path=${encodeURIComponent(target.toString())}`;
}
