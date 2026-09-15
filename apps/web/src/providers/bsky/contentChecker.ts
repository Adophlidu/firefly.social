import { isBsky } from '#/providers/bsky/bskyTypes.js';

export const AppBskyEmbed = {
    isImage: isBsky.embedImagesView,
    isExternal: isBsky.embedExternalView,
    isVideo: isBsky.embedVideoView,
    isLinkFacet: isBsky.richtextFacetLink,
};
export const AppBskyRecord = { isEmbedRecord: isBsky.embedRecordViewRecord };
export const AppBskyFeed = {
    isThreadViewPost: isBsky.feedThreadViewPost,
    isPostView: isBsky.feedPostView,
    isReasonRepost: isBsky.feedReasonRepost,
};
export const AppBskyProfile = {
    isProfileViewBasic: isBsky.actorProfileViewBasic,
    isProfileView: isBsky.actorProfileView,
    isProfileViewDetailed: isBsky.actorProfileViewDetailed,
};
