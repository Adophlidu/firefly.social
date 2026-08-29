import { PageRoute } from '@dimensiondev/enums';

export function isPathnameForceRedirect(pathname: string): boolean {
    // `/` only redirects onward — signed-out visitors land on the public /posts
    // (Discover) feed, so never force them to /signup from here.
    return [PageRoute.FollowingPosts].includes(pathname as PageRoute);
}
