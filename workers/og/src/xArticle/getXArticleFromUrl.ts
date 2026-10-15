import { FIREFLY_NITTER_URL } from '@dimensiondev/constants/static';

import { X_ARTICLE_REGEX } from '#/regexp.js';
import type { SyndicationTweet, XArticle } from '#/xArticle/types.js';

const REQUEST_TIMEOUT = 8_000;
// The syndication endpoint answers 400 when no User-Agent is sent, which is the Workers default.
const REQUEST_HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; Firefly/1.0)' };
// Nitter search also returns tweets that merely share the link; only the publishing tweet carries the article.
const MAX_CANDIDATES = 5;

// Same token react-tweet derives; the endpoint rejects requests without one.
function getSyndicationToken(tweetId: string) {
    return ((Number(tweetId) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');
}

async function getSyndicationTweet(tweetId: string): Promise<SyndicationTweet | null> {
    const url = new URL('https://cdn.syndication.twimg.com/tweet-result');
    url.searchParams.set('id', tweetId);
    url.searchParams.set('token', getSyndicationToken(tweetId));

    const response = await fetch(url, { headers: REQUEST_HEADERS, signal: AbortSignal.timeout(REQUEST_TIMEOUT) });
    if (!response.ok) return null;
    if (!response.headers.get('content-type')?.includes('application/json')) return null;
    return response.json();
}

async function searchTweetIdsOnNitter(query: string): Promise<string[]> {
    const url = new URL('/api/search', FIREFLY_NITTER_URL);
    url.searchParams.set('q', query);

    const response = await fetch(url, { headers: REQUEST_HEADERS, signal: AbortSignal.timeout(REQUEST_TIMEOUT) });
    if (!response.ok) return [];
    const json: { data?: { timeline?: Array<{ id?: string }> } } = await response.json();
    return (json.data?.timeline ?? []).flatMap((tweet) => (tweet.id ? [tweet.id] : []));
}

function formatXArticle(tweet: SyndicationTweet): XArticle | null {
    const { article, user } = tweet;
    if (!article?.rest_id || !article.title) return null;

    return {
        id: article.rest_id,
        tweetId: tweet.id_str,
        title: article.title,
        previewText: article.preview_text,
        cover: article.cover_media?.media_info?.original_img_url,
        author: {
            handle: user.screen_name,
            displayName: user.name,
        },
    };
}

/**
 * Resolve an X Article link to the article published by its tweet.
 *
 * - x.com/<user>/article/<tweetId>: the id is the publishing tweet.
 * - x.com/i/article/<articleId>: the article id cannot be turned into a tweet id,
 *   so search Nitter for the link and pick the tweet whose article matches.
 */
export async function getXArticleFromUrl(url: string): Promise<XArticle | null> {
    const matched = url.match(X_ARTICLE_REGEX);
    if (!matched) return null;

    const [, owner, id] = matched;

    if (owner !== 'i') {
        const tweet = await getSyndicationTweet(id);
        return tweet ? formatXArticle(tweet) : null;
    }

    // `url:` matches the expanded link; a bare id query misses some tweets. Nitter search
    // intermittently answers "No results found", so retry before giving up.
    let tweetIds: string[] = [];
    for (const query of [`url:${id}`, id, `url:${id}`]) {
        tweetIds = await searchTweetIdsOnNitter(query);
        if (tweetIds.length) break;
    }
    for (const tweetId of tweetIds.slice(0, MAX_CANDIDATES)) {
        const tweet = await getSyndicationTweet(tweetId);
        if (tweet?.article?.rest_id === id) return formatXArticle(tweet);
    }
    return null;
}
