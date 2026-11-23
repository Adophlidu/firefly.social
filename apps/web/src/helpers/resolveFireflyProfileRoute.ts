import {
    type FireflyAssetsFilter,
    FireflyProfileTab,
    type FireflyTradesFilter,
    isFireflyAssetsFilter,
    isFireflyProfileTab,
    isFireflyTradesFilter,
} from '#/constants/fireflyProfile.js';

/**
 * Maps the `/profile/firefly/:uid/:tab/:filter` segments to a valid tab and sub-tab. Segments are
 * matched case-insensitively; an unknown tab falls back to Portfolio and an unknown sub-tab to the
 * tab's default (FW-8439).
 */
export function resolveFireflyProfileRoute(
    tab: string,
    filter?: string,
): { tab: FireflyProfileTab; filter?: FireflyAssetsFilter | FireflyTradesFilter } {
    const normalizedTab = tab.toLowerCase();
    if (!isFireflyProfileTab(normalizedTab)) return { tab: FireflyProfileTab.Portfolio };

    const normalizedFilter = filter?.toLowerCase();
    if (!normalizedFilter) return { tab: normalizedTab };
    if (normalizedTab === FireflyProfileTab.Assets && isFireflyAssetsFilter(normalizedFilter)) {
        return { tab: normalizedTab, filter: normalizedFilter };
    }
    if (normalizedTab === FireflyProfileTab.Trades && isFireflyTradesFilter(normalizedFilter)) {
        return { tab: normalizedTab, filter: normalizedFilter };
    }
    return { tab: normalizedTab };
}
