import { Source } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';

import { resolveSourceFromUrl } from '#/helpers/resolveSource.js';

export function getCurrentSourceFromUrl() {
    if (!bom.document) return Source.Farcaster;
    const searchParams = new URLSearchParams(location.search);
    const source = searchParams.get('source');
    if (!source) return Source.Farcaster;
    return resolveSourceFromUrl(source);
}
