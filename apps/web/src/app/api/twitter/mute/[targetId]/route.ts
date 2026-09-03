import { createTwitterActionRoute } from '#/providers/twitter/createTwitterActionRoute.js';

export const POST = createTwitterActionRoute({
    param: 'targetId',
    action: (v2, selfId, targetId) => v2.mute(selfId, targetId),
    logTag: '[twitter] v2.mute',
    respondWithData: true,
});

export const DELETE = createTwitterActionRoute({
    param: 'targetId',
    action: (v2, selfId, targetId) => v2.unmute(selfId, targetId),
    logTag: '[twitter] v2.unmute',
    respondWithData: true,
});
