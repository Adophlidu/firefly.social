import type { Source } from '@dimensiondev/enums';
import { HomeTab, PageRoute } from '@dimensiondev/enums';
import { unreachable } from '@dimensiondev/utils/unreachable';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import urlcat from 'urlcat';

export function resolveHomeUrl(tab: HomeTab, source: Source) {
    switch (tab) {
        case HomeTab.Discover:
            return urlcat(PageRoute.Discover, {
                source: resolveSourceInUrl(source),
            });
        case HomeTab.Following:
            return urlcat(PageRoute.Following, {
                source: resolveSourceInUrl(source),
            });
        default:
            unreachable(tab);
    }
}
