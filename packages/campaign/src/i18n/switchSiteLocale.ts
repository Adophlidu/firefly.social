import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';

import { isEmbedded } from '#/bridge/isEmbedded.js';
import { APP_LOCALE_CHOICE_COOKIE, LOCALE_COOKIE } from '#/i18n/locale.js';

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * Every campaign language switcher calls this, so a pick switches firefly.social too: it writes the
 * site's locale cookie and tells the embedding site, which re-renders when the campaign closes. A page
 * cannot change the Firefly app's language, so there the pick only applies to campaign pages. The
 * caller refreshes its own page.
 */
export function switchSiteLocale(locale: string) {
    const cookie = nativeBridgeProvider.supported ? APP_LOCALE_CHOICE_COOKIE : LOCALE_COOKIE;
    document.cookie = `${cookie}=${locale};path=/;max-age=${LOCALE_COOKIE_MAX_AGE};samesite=lax`;
    if (isEmbedded()) void iframeBridgeProvider.request(IframeBridgeMethod.CHANGE_LANGUAGE, { locale });
}
