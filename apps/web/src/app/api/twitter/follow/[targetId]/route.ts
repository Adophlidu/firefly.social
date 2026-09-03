import { createTwitterActionRoute } from '#/providers/twitter/createTwitterActionRoute.js';

export const POST = createTwitterActionRoute({
    param: 'targetId',
    action: (v2, selfId, targetId) => v2.follow(selfId, targetId),
    logTag: '[twitter] v2.follow',
});
