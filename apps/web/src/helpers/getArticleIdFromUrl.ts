import { Md5 } from '@dimensiondev/utils/md5';

import {
    LIMO_REGEXP,
    MIRROR_ARTICLE_REGEXP,
    MIRROR_SUBDOMAIN_ARTICLE_REGEXP,
    PARAGRAPH_ARTICLE_REGEXP,
} from '#/constants/regexp.js';
import { getParagraphArticleIdWithLink } from '#/providers/firefly/article/getParagraphArticleIdWithLink.js';

export async function getArticleIdFromUrl(url: string) {
    if (LIMO_REGEXP.test(url)) {
        return Md5.hashStr(url);
    }
    if (MIRROR_ARTICLE_REGEXP.test(url)) {
        return url.match(MIRROR_ARTICLE_REGEXP)?.[1];
    }

    if (MIRROR_SUBDOMAIN_ARTICLE_REGEXP.test(url)) {
        return url.match(MIRROR_SUBDOMAIN_ARTICLE_REGEXP)?.[1];
    }

    if (PARAGRAPH_ARTICLE_REGEXP.test(url)) {
        return getParagraphArticleIdWithLink(url.replace('/view/', '/'));
    }
    return;
}
