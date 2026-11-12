/** Sub-tabs of the Firefly account profile (`/profile/firefly/:uid/:tab`); Portfolio is the bare URL. */
export enum FireflyProfileTab {
    Portfolio = 'portfolio',
    Assets = 'assets',
    Takes = 'takes',
    Trades = 'trades',
}

export const FIREFLY_PROFILE_TABS = [
    FireflyProfileTab.Portfolio,
    FireflyProfileTab.Assets,
    FireflyProfileTab.Takes,
    FireflyProfileTab.Trades,
] as const;

export function isFireflyProfileTab(value: string): value is FireflyProfileTab {
    return (FIREFLY_PROFILE_TABS as readonly string[]).includes(value);
}
