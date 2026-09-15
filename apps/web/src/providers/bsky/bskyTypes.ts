import type {
    AppBskyActorDefs,
    AppBskyActorProfile,
    AppBskyEmbedExternal,
    AppBskyEmbedImages,
    AppBskyEmbedRecord,
    AppBskyEmbedRecordWithMedia,
    AppBskyEmbedVideo,
    AppBskyFeedDefs,
    AppBskyFeedGenerator,
    AppBskyFeedLike,
    AppBskyFeedPost,
    AppBskyFeedPostgate,
    AppBskyFeedRepost,
    AppBskyFeedThreadgate,
    AppBskyGraphBlock,
    AppBskyGraphFollow,
    AppBskyGraphList,
    AppBskyRichtextFacet,
    ComAtprotoLabelDefs,
    ComAtprotoRepoApplyWrites,
} from '@atproto/api';
import { BskyEmbedType } from '@dimensiondev/enums';

import { BskyType } from '#/providers/bsky/bskyEnums.js';

interface BskyTypeMap {
    [BskyType.ActorProfile]: AppBskyActorProfile.Record;
    [BskyType.FeedPost]: AppBskyFeedPost.Record;
    [BskyType.FeedLike]: AppBskyFeedLike.Record;
    [BskyType.FeedRepost]: AppBskyFeedRepost.Record;
    [BskyType.GraphFollow]: AppBskyGraphFollow.Record;
    [BskyType.GraphBlock]: AppBskyGraphBlock.Record;
    [BskyType.FeedGenerator]: AppBskyFeedGenerator.Record;
    [BskyType.GraphList]: AppBskyGraphList.Record;
    [BskyType.FeedThreadgate]: AppBskyFeedThreadgate.Record;
    [BskyType.FeedPostgate]: AppBskyFeedPostgate.Record;
    [BskyType.PostgateDisableRule]: AppBskyFeedPostgate.DisableRule;
    [BskyType.SelfLabels]: ComAtprotoLabelDefs.SelfLabels;
    [BskyType.RepoWriteCreate]: ComAtprotoRepoApplyWrites.Create;
    [BskyType.RepoWriteCreateResult]: ComAtprotoRepoApplyWrites.CreateResult;
    [BskyType.ActorProfileViewBasic]: AppBskyActorDefs.ProfileViewBasic;
    [BskyType.ActorProfileView]: AppBskyActorDefs.ProfileView;
    [BskyType.ActorProfileViewDetailed]: AppBskyActorDefs.ProfileViewDetailed;
    [BskyType.ActorStatusView]: AppBskyActorDefs.StatusView;
    [BskyType.ActorAdultContentPref]: AppBskyActorDefs.AdultContentPref;
    [BskyType.ActorContentLabelPref]: AppBskyActorDefs.ContentLabelPref;
    [BskyType.ActorLabelersPref]: AppBskyActorDefs.LabelersPref;
    [BskyType.ActorMutedWordsPref]: AppBskyActorDefs.MutedWordsPref;
    [BskyType.ActorHiddenPostsPref]: AppBskyActorDefs.HiddenPostsPref;
    [BskyType.ActorInterestsPref]: AppBskyActorDefs.InterestsPref;
    [BskyType.ActorSavedFeedsPrefV2]: AppBskyActorDefs.SavedFeedsPrefV2;
    [BskyType.ActorSavedFeedsPref]: AppBskyActorDefs.SavedFeedsPref;
    [BskyType.FeedThreadViewPost]: AppBskyFeedDefs.ThreadViewPost;
    [BskyType.FeedPostView]: AppBskyFeedDefs.PostView;
    [BskyType.FeedReasonRepost]: AppBskyFeedDefs.ReasonRepost;
    [BskyType.FeedThreadgateFollowingRule]: AppBskyFeedThreadgate.FollowingRule;
    [BskyType.FeedThreadgateFollowerRule]: AppBskyFeedThreadgate.FollowerRule;
    [BskyType.FeedThreadgateMentionRule]: AppBskyFeedThreadgate.MentionRule;
    [BskyType.RichtextFacetLink]: AppBskyRichtextFacet.Link;
    [BskyType.RichtextFacetMention]: AppBskyRichtextFacet.Mention;
    [BskyType.RichtextFacetTag]: AppBskyRichtextFacet.Tag;
    [BskyEmbedType.Images]: AppBskyEmbedImages.Main;
    [BskyType.EmbedImagesView]: AppBskyEmbedImages.View;
    [BskyEmbedType.External]: AppBskyEmbedExternal.Main;
    [BskyType.EmbedExternalView]: AppBskyEmbedExternal.View;
    [BskyEmbedType.Video]: AppBskyEmbedVideo.Main;
    [BskyType.EmbedVideoView]: AppBskyEmbedVideo.View;
    [BskyEmbedType.Record]: AppBskyEmbedRecord.Main;
    [BskyType.EmbedRecordView]: AppBskyEmbedRecord.View;
    [BskyType.EmbedRecordViewRecord]: AppBskyEmbedRecord.ViewRecord;
    [BskyType.EmbedRecordViewBlocked]: AppBskyEmbedRecord.ViewBlocked;
    [BskyEmbedType.RecordWithMedia]: AppBskyEmbedRecordWithMedia.Main;
    [BskyType.EmbedRecordWithMediaView]: AppBskyEmbedRecordWithMedia.View;
}

/** The wire tag selects the result type; callers never supply an unchecked type parameter. */
function createTypeTest<K extends keyof BskyTypeMap>(type: K) {
    return <V>(value: V): value is V & BskyTypeMap[K] =>
        !!value && typeof value === 'object' && '$type' in value && value.$type === type;
}

export const isBsky = {
    actorProfile: createTypeTest(BskyType.ActorProfile),
    feedPost: createTypeTest(BskyType.FeedPost),
    feedLike: createTypeTest(BskyType.FeedLike),
    feedRepost: createTypeTest(BskyType.FeedRepost),
    graphFollow: createTypeTest(BskyType.GraphFollow),
    graphBlock: createTypeTest(BskyType.GraphBlock),
    feedGenerator: createTypeTest(BskyType.FeedGenerator),
    graphList: createTypeTest(BskyType.GraphList),
    feedThreadgate: createTypeTest(BskyType.FeedThreadgate),
    feedPostgate: createTypeTest(BskyType.FeedPostgate),
    postgateDisableRule: createTypeTest(BskyType.PostgateDisableRule),
    selfLabels: createTypeTest(BskyType.SelfLabels),
    repoWriteCreate: createTypeTest(BskyType.RepoWriteCreate),
    repoWriteCreateResult: createTypeTest(BskyType.RepoWriteCreateResult),
    actorProfileViewBasic: createTypeTest(BskyType.ActorProfileViewBasic),
    actorProfileView: createTypeTest(BskyType.ActorProfileView),
    actorProfileViewDetailed: createTypeTest(BskyType.ActorProfileViewDetailed),
    actorStatusView: createTypeTest(BskyType.ActorStatusView),
    actorAdultContentPref: createTypeTest(BskyType.ActorAdultContentPref),
    actorContentLabelPref: createTypeTest(BskyType.ActorContentLabelPref),
    actorLabelersPref: createTypeTest(BskyType.ActorLabelersPref),
    actorMutedWordsPref: createTypeTest(BskyType.ActorMutedWordsPref),
    actorHiddenPostsPref: createTypeTest(BskyType.ActorHiddenPostsPref),
    actorInterestsPref: createTypeTest(BskyType.ActorInterestsPref),
    actorSavedFeedsPrefV2: createTypeTest(BskyType.ActorSavedFeedsPrefV2),
    actorSavedFeedsPref: createTypeTest(BskyType.ActorSavedFeedsPref),
    feedThreadViewPost: createTypeTest(BskyType.FeedThreadViewPost),
    feedPostView: createTypeTest(BskyType.FeedPostView),
    feedReasonRepost: createTypeTest(BskyType.FeedReasonRepost),
    feedThreadgateFollowingRule: createTypeTest(BskyType.FeedThreadgateFollowingRule),
    feedThreadgateFollowerRule: createTypeTest(BskyType.FeedThreadgateFollowerRule),
    feedThreadgateMentionRule: createTypeTest(BskyType.FeedThreadgateMentionRule),
    richtextFacetLink: createTypeTest(BskyType.RichtextFacetLink),
    richtextFacetMention: createTypeTest(BskyType.RichtextFacetMention),
    richtextFacetTag: createTypeTest(BskyType.RichtextFacetTag),
    embedImages: createTypeTest(BskyEmbedType.Images),
    embedImagesView: createTypeTest(BskyType.EmbedImagesView),
    embedExternal: createTypeTest(BskyEmbedType.External),
    embedExternalView: createTypeTest(BskyType.EmbedExternalView),
    embedVideo: createTypeTest(BskyEmbedType.Video),
    embedVideoView: createTypeTest(BskyType.EmbedVideoView),
    embedRecord: createTypeTest(BskyEmbedType.Record),
    embedRecordView: createTypeTest(BskyType.EmbedRecordView),
    embedRecordViewRecord: createTypeTest(BskyType.EmbedRecordViewRecord),
    embedRecordViewBlocked: createTypeTest(BskyType.EmbedRecordViewBlocked),
    embedRecordWithMedia: createTypeTest(BskyEmbedType.RecordWithMedia),
    embedRecordWithMediaView: createTypeTest(BskyType.EmbedRecordWithMediaView),
};
