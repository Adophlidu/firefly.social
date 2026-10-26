import { SourceInURL } from '@dimensiondev/enums';
import urlcat from 'urlcat';

import { isCustomLensNamespace } from '#/helpers/isCustomLensNamespace.js';
import { parseLensRouteId } from '#/helpers/lensRouteId.js';

/**
 * The public pathname of a profile page from its route params, for canonical and og:url.
 * A Lens route id with a custom namespace (`foo:0x<namespace>`) maps back to `foo?namespace=0x…`.
 */
export function resolveProfilePagePathname(sourceInUrl: string, id: string, category?: string) {
    if (sourceInUrl !== SourceInURL.Lens) {
        return category ? `/profile/${sourceInUrl}/${id}/${category}` : `/profile/${sourceInUrl}/${id}`;
    }

    const { handle, namespace } = parseLensRouteId(id);
    const pathname = category
        ? urlcat('/profile/:source/:handle/:category', { source: sourceInUrl, handle, category })
        : urlcat('/profile/:source/:handle', { source: sourceInUrl, handle });
    return isCustomLensNamespace(namespace) ? urlcat(pathname, { namespace }) : pathname;
}
