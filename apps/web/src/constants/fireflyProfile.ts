import { IS_PRODUCTION } from '@dimensiondev/constants';

/** Sub-tabs of the Firefly account profile (`/profile/firefly/:uid/:tab`); Portfolio is the bare URL. */
export enum FireflyProfileTab {
    Portfolio = 'portfolio',
    Assets = 'assets',
    Takes = 'takes',
    Trades = 'trades',
}

// Takes has no data yet (FW-8362), so it stays out of production; its URL 404s there too.
export const FIREFLY_PROFILE_TABS: readonly FireflyProfileTab[] = [
    FireflyProfileTab.Portfolio,
    FireflyProfileTab.Assets,
    ...(IS_PRODUCTION ? [] : [FireflyProfileTab.Takes]),
    FireflyProfileTab.Trades,
];

export function isFireflyProfileTab(value: string): value is FireflyProfileTab {
    return (FIREFLY_PROFILE_TABS as readonly string[]).includes(value);
}
