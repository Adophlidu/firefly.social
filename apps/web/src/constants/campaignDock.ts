export interface CampaignDockEntries {
    /** The closed Firefly Wallet button. A campaign can open the wallet itself either way. */
    wallet?: boolean;
    /** The Firefly AI launcher and its docked window. */
    ai?: boolean;
}

/**
 * Campaign pages that show the site's floating entries, by pathname. Both are off by default, so a
 * new campaign needs nothing here. To turn one on: `'/event/<slug>': { wallet: true }`.
 */
export const CAMPAIGN_DOCK_ENTRIES: Readonly<Record<string, CampaignDockEntries>> = {};
