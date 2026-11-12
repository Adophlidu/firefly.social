import { DEFAULT_EXPLORE_TYPE } from '@dimensiondev/constants/computed';
import { first } from 'lodash-es';
import { useMemo } from 'react';

import { resolveExploreUrl } from '#/helpers/resolveExploreUrl.js';
import { useExploreTabs } from '#/hooks/useExploreTabs.js';

/** The explore landing page: the first explore tab's link when it is the default type. */
export function useExploreEntryHref() {
    const exploreTabs = useExploreTabs();
    return useMemo(() => {
        const firstTab = first(exploreTabs);
        if (firstTab?.type !== DEFAULT_EXPLORE_TYPE) return resolveExploreUrl(DEFAULT_EXPLORE_TYPE);

        return firstTab.link || resolveExploreUrl(DEFAULT_EXPLORE_TYPE);
    }, [exploreTabs]);
}
