import { PageRoute } from '@dimensiondev/enums';

export function isPathnameForceRedirect(pathname: string): boolean {
    // /posts (Discover) is public — keep it browsable for signed-out visitors.
    return [PageRoute.Home, PageRoute.FollowingPosts].includes(pathname as PageRoute);
}
