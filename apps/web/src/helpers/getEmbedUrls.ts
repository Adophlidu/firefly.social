import { fixUrlProtocol } from '@dimensiondev/utils/parseUrl';
import { compact, uniqBy } from 'lodash-es';

import { EMAIL_REGEX, FULL_ENS_REGEXP, URL_REGEX } from '#/constants/regexp.js';

function fixUrls(urls: Array<string | undefined>) {
    return uniqBy(compact(urls), (x) => x).map(fixUrlProtocol);
}

const emailRegExp = new RegExp(EMAIL_REGEX, 'g');

const BLOCKED_URLS = ['imagedelivery.net'];

export function getEmbedUrls(content: string, embedUrls: string[]) {
    const matchedUrls = fixUrls(
        [...content.replaceAll(emailRegExp, '').matchAll(URL_REGEX)]
            .map((x) => x[0])
            .filter((x) => !FULL_ENS_REGEXP.test(x)),
    );
    const oembedUrls = fixUrls([...matchedUrls, ...embedUrls]);
    return oembedUrls.filter((x) => !BLOCKED_URLS.some((y) => x.includes(y)));
}
