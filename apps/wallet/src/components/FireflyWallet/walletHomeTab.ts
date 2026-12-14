/**
 * Wallets-home tabs (FW-8181). Tabs are a `?tab=` search param on `/` rather
 * than routes: `/perps` is taken by the perps app, so a `_home.perps` route
 * would collide with it in the generated route tree (likewise `/cards`, the
 * Cards account page of FW-8222).
 */
export const WALLET_HOME_TABS = ['crypto', 'stocks', 'predictions', 'perps', 'cards'] as const;

export type WalletHomeTab = (typeof WALLET_HOME_TABS)[number];

const DEFAULT_WALLET_HOME_TAB: WalletHomeTab = 'crypto';

export function normalizeWalletHomeTab(tab: string | undefined): WalletHomeTab {
    return WALLET_HOME_TABS.find((candidate) => candidate === tab) ?? DEFAULT_WALLET_HOME_TAB;
}
