import { DEFAULT_EXPLORE_TYPE } from '@dimensiondev/constants/computed';
import { redirect, RedirectType } from 'next/navigation.js';

import { resolveExploreUrl } from '#/helpers/resolveExploreUrl.js';

// Bare /explore has no tab of its own; land on the default explore tab instead of a 404.
export default function Page() {
    redirect(resolveExploreUrl(DEFAULT_EXPLORE_TYPE), RedirectType.replace);
}
