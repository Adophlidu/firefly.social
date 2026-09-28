/**
 * Wallets-home tabs (FW-8181). Tabs are a `?tab=` search param on `/` rather
 * than routes: `/perps` is taken by the perps app, so a `_home.perps` route
 * would collide with it in the generated route tree.
 */
export const WALLET_HOME_TABS = ['crypto', 'stocks', 'predictions', 'perps'] as const;

export type WalletHomeTab = (typeof WALLET_HOME_TABS)[number];

export const DEFAULT_WALLET_HOME_TAB: WalletHomeTab = 'crypto';

export function normalizeWalletHomeTab(tab: string | undefined): WalletHomeTab {
    return WALLET_HOME_TABS.find((candidate) => candidate === tab) ?? DEFAULT_WALLET_HOME_TAB;
}
