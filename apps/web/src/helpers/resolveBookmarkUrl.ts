import type { BookmarkSource } from '@dimensiondev/enums';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import urlcat from 'urlcat';

export function resolveBookmarkUrl(source: BookmarkSource) {
    return urlcat('/bookmarks/:source', { source: resolveSourceInUrl(source) });
}
