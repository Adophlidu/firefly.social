import urlcat from 'urlcat';

import { FireflyProfileTab } from '#/constants/fireflyProfile.js';

/** `/profile/firefly/:uid[/:tab]`; Portfolio is the bare URL. */
export function getFireflyProfileUrl(uid: string, tab?: FireflyProfileTab) {
    if (!tab || tab === FireflyProfileTab.Portfolio) return urlcat('/profile/firefly/:uid', { uid });
    return urlcat('/profile/firefly/:uid/:tab', { uid, tab });
}
