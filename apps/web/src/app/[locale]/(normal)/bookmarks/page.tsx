import { DEFAULT_BOOKMARK_SOURCE } from '@dimensiondev/constants/computed';

import { redirect, RedirectType } from '#/esm/navigation/server.js';
import { resolveBookmarkUrl } from '#/helpers/resolveBookmarkUrl.js';

export default function Page() {
    redirect(resolveBookmarkUrl(DEFAULT_BOOKMARK_SOURCE), RedirectType.replace);
}
