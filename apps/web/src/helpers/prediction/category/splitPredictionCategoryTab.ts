import {
    PREDICTION_CATEGORY_BRACKET_TAB,
    PREDICTION_CATEGORY_GAMES_TAB,
    PREDICTION_CATEGORY_GROUPS_TAB,
    PREDICTION_CATEGORY_PROPS_TAB,
    type PredictionCategoryTab,
} from '#/helpers/prediction/category/constants.js';

/** Tabs addressed by a trailing path segment (`/predictions/category/esports/lol/props`); Games is the bare URL. */
const PATH_TABS: readonly string[] = [
    PREDICTION_CATEGORY_PROPS_TAB,
    PREDICTION_CATEGORY_GROUPS_TAB,
    PREDICTION_CATEGORY_BRACKET_TAB,
];

export function isPredictionCategoryPathTab(value: string | null | undefined): value is PredictionCategoryTab {
    return !!value && PATH_TABS.includes(value);
}

/** Splits the `[...slugs]` segments into the category slugs and the tab (FW-8439). */
export function splitPredictionCategoryTab(segments: string[]): { slugs: string[]; tab: PredictionCategoryTab } {
    const last = segments.at(-1);
    // A lone segment is always a category slug.
    if (segments.length > 1 && isPredictionCategoryPathTab(last)) {
        return { slugs: segments.slice(0, -1), tab: last };
    }
    return { slugs: segments, tab: PREDICTION_CATEGORY_GAMES_TAB };
}
