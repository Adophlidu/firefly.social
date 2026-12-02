import { ExploreType, SearchType } from '@dimensiondev/enums';

const EXPLORE_TO_SEARCH_TYPE: Partial<Record<ExploreType, SearchType>> = {
    [ExploreType.CryptoTrends]: SearchType.Tokens,
    [ExploreType.TopProfiles]: SearchType.Profiles,
    [ExploreType.TopChannels]: SearchType.Clubs,
    [ExploreType.Prediction]: SearchType.Prediction,
};

/**
 * The search type that matches the Explore tab of a locale-stripped pathname, so a plain keyword
 * typed on /explore/tokens searches tokens instead of posts. Tabs without a search of their own
 * (Truth Social, Projects) and pages outside Explore return undefined.
 */
export function resolveExploreSearchType(pathname: string) {
    const explore = pathname.match(/^\/explore\/([^/?#]+)/)?.[1];
    if (!explore) return;
    return EXPLORE_TO_SEARCH_TYPE[explore as ExploreType];
}
