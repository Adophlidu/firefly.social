import { createTwitterActionRoute } from '#/providers/twitter/createTwitterActionRoute.js';

export const POST = createTwitterActionRoute({
    param: 'postId',
    action: (v2, selfId, postId) => v2.like(selfId, postId),
    logTag: '[twitter] v2.like',
});
