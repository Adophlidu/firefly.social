import { PageRoute, SourceInURL } from '@dimensiondev/enums';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { matchPath } from '@dimensiondev/utils/matchPath';

import { isDiscoverSource, isHomeTakesSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';

export function parseDiscoverPageUrl(pathname: string) {
    if (isRoutePathname(pathname, PageRoute.PredictionCategory)) return null;
    if (isRoutePathname(pathname, `/${SourceInURL.Prediction}/category`)) return null;
    const matched = matchPath(PageRoute.Discover, pathname, true);
    if (!matched) return null;
    const source = resolveSourceFromUrlNoFallback(matched.source);
    if (!source || !(isDiscoverSource(source) || isHomeTakesSource(source))) return null;
    return { source };
}
