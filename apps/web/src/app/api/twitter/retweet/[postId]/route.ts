import { createTwitterActionRoute } from '#/providers/twitter/createTwitterActionRoute.js';

export const POST = createTwitterActionRoute({
    param: 'postId',
    action: (v2, selfId, postId) => v2.retweet(selfId, postId),
    logTag: '[twitter] v2.retweet',
    // Tolerate "already retweeted" - treat as success.
    tolerate: (errors) => errors.length === 1 && !!errors[0].detail?.includes('You have already retweeted'),
});
