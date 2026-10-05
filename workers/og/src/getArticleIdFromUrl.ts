import { Md5 } from '@dimensiondev/md5';
import type { Context } from 'hono';

import { getParagraphArticleIdWithLink } from '#/getParagraphArticleIdWithLink.js';

const PARAGRAPH_ARTICLE_REGEXP = /https?:\/\/paragraph\.xyz(\/view)?\/@([^/]+)\/(.+)/;
const MIRROR_SUBDOMAIN_ARTICLE_REGEXP = /^https:\/\/.*\.mirror\.xyz\/(.*)$/;
const MIRROR_ARTICLE_REGEXP = /https?:\/\/mirror\.xyz\/[^/]+\/([^/]+)/;

export async function getArticleIdFromUrl(url: string, c: Context) {
    if (url.startsWith('https://vitalik.eth.limo/general/')) {
        return Md5.hashStr(url);
    }
    if (MIRROR_ARTICLE_REGEXP.test(url)) {
        return url.match(MIRROR_ARTICLE_REGEXP)?.[1];
    }

    if (MIRROR_SUBDOMAIN_ARTICLE_REGEXP.test(url)) {
        return url.match(MIRROR_SUBDOMAIN_ARTICLE_REGEXP)?.[1];
    }

    if (PARAGRAPH_ARTICLE_REGEXP.test(url)) {
        return getParagraphArticleIdWithLink(url.replace('/view/', '/'), c);
    }
    return;
}
