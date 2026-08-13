import { PageRoute } from '@dimensiondev/enums';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';

import { usePathname } from '#/esm/navigation.js';

export function useIsPostDetailPage() {
    const pathname = usePathname();
    return isRoutePathname(pathname, PageRoute.PostDetail, true);
}
