import { createTwitterActionRoute } from '#/providers/twitter/createTwitterActionRoute.js';

export const POST = createTwitterActionRoute({
    param: 'targetId',
    action: (v2, selfId, targetId) => v2.block(selfId, targetId),
    logTag: '[twitter] v2.block',
    respondWithData: true,
});

export const DELETE = createTwitterActionRoute({
    param: 'targetId',
    action: (v2, selfId, targetId) => v2.unblock(selfId, targetId),
    logTag: '[twitter] v2.unblock',
    respondWithData: true,
});
