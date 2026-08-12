import { fixUrlProtocol } from '@dimensiondev/utils/parseUrl';
import { uniqBy } from 'lodash-es';

import { URL_REGEX } from '#/constants/regexp.js';

export function matchUrls(content: string): string[] {
    if (!content) return [];

    URL_REGEX.lastIndex = 0;

    return uniqBy(
        [...content.matchAll(URL_REGEX)].map((x) => fixUrlProtocol(x[0])),
        (x) => x.toLowerCase(),
    );
}
