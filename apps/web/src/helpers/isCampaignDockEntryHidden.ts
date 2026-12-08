import { CAMPAIGN_DOCK_ENTRIES, type CampaignDockEntries } from '#/constants/campaignDock.js';
import { isEventIframeShellPath } from '#/helpers/isEventIframeShellPath.js';

/** True on a campaign page that has not turned this floating entry on in `CAMPAIGN_DOCK_ENTRIES`. */
export function isCampaignDockEntryHidden(pathname: string, entry: keyof CampaignDockEntries): boolean {
    return isEventIframeShellPath(pathname) && !CAMPAIGN_DOCK_ENTRIES[pathname]?.[entry];
}
