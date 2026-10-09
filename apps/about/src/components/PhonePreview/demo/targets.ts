/**
 * `data-demo` target keys for the auto-play touch demo. Components tag their
 * tappable controls with `data-demo={DEMO_TARGET.x}`; the demo runner locates
 * them by selector and drives a scripted tap.
 */
export const DEMO_TARGET = {
    swapReview: 'swap-review',
    predCard: 'pred-card',
    predDetailScroll: 'pred-detail-scroll',
    predMarketBuy: 'pred-market-buy',
    orderPlace: 'order-place',
    rewardBanner: 'reward-banner',
    claimProceeds: 'claim-proceeds',
    key0: 'kp-0',
    key1: 'kp-1',
    key2: 'kp-2',
    key5: 'kp-5',
    feedScroll: 'feed-scroll',
    detailScroll: 'detail-scroll',
    detailBack: 'detail-back',
} as const;

/** `data-demo` value for a keyboard key (e.g. "kp-2", "kp-back"). */
export const keypadDemo = (label: string) => `kp-${label}`;

/** `data-demo` value for a feed post by index (e.g. "post-1"). */
export const postDemo = (index: number) => `post-${index}`;

/** `data-demo` value for a feed sub-tab pill (e.g. "subtab-Trades"). */
export const subtabDemo = (tab: string) => `subtab-${tab}`;

/** `data-demo` value for a trade card's Buy button by index (e.g. "trade-buy-2"). */
export const tradeBuyDemo = (index: number) => `trade-buy-${index}`;

export type DemoTargetKey = (typeof DEMO_TARGET)[keyof typeof DEMO_TARGET];

/** Selector for a `data-demo` value (a DEMO_TARGET value or a dynamic key). */
export const demoSelector = (key: string) => `[data-demo="${key}"]`;
