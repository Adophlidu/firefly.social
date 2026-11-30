import type { AppBskyEmbedRecord, AppBskyEmbedRecordWithMedia, AppBskyFeedDefs, AppBskyFeedPost } from '@atproto/api';
import { AttachmentType, PostType, RestrictionType, SessionType, Source } from '@dimensiondev/enums';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { produce } from 'immer';
import { compact, first, initial, isUndefined, omitBy } from 'lodash-es';

import { TENOR_GIF_REGEXP } from '#/constants/regexp.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { isFireflyPostUrl } from '#/helpers/fireflyPostUrl.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { parseKlipyGifUri } from '#/helpers/klipyGif.js';
import { resolveBskyVideoThumbnail } from '#/helpers/resolveBskyVideoThumbnail.js';
import { PostAtUri } from '#/providers/bsky/AtUri.js';
import { BskyType } from '#/providers/bsky/bskyEnums.js';
import { BskyRichText as RichText } from '#/providers/bsky/BskyRichText.js';
import { isBsky } from '#/providers/bsky/bskyTypes.js';
import { AppBskyEmbed, AppBskyFeed, AppBskyRecord } from '#/providers/bsky/contentChecker.js';
import { formatBskyModeratorProfile } from '#/providers/bsky/formatBskyModeratorProfile.js';
import { formatBskyProfile } from '#/providers/bsky/formatBskyProfile.js';
import type { Attachment, Post, Profile } from '#/providers/types/SocialMedia.js';

function parseBskyGifUri(uri: string): boolean {
    const parsedURL = parseUrl(uri);
    if (!parsedURL) return false;
    const height = parsedURL.searchParams.get('hh');
    const width = parsedURL.searchParams.get('ww');
    const isEndOfGIF = parsedURL.pathname.endsWith('.gif');
    return isEndOfGIF && !!height && !!width;
}

function formatBskyMedia(embed: unknown): Post['metadata']['content'] {
    const attachments: Attachment[] = [];
    if (AppBskyEmbed.isImage(embed)) {
        attachments.push(
            ...embed.images.map<Attachment>((image) => {
                return {
                    type: AttachmentType.Image,
                    uri: image.thumb,
                    alt: image.alt || undefined,
                    width: image.aspectRatio?.width,
                    height: image.aspectRatio?.height,
                };
            }),
        );
    }
    if (AppBskyEmbed.isExternal(embed) && parseBskyGifUri(embed.external.uri)) {
        const [, ns = '', name = ''] = embed.external.uri.match(TENOR_GIF_REGEXP) || [];
        const klipyGif = parseKlipyGifUri(embed.external.uri);
        if (ns.endsWith('AC') && name && embed.external.thumb) {
            attachments.push({
                type: AttachmentType.AnimatedGif,
                // gif -> webm
                uri: `https://media.tenor.com/${ns.replace(/AC$/, 'P3')}/${name}.webm`,
                coverUri: embed.external.thumb,
                title: embed.external.title,
            });
        } else if (klipyGif && embed.external.thumb) {
            attachments.push({
                type: AttachmentType.AnimatedGif,
                uri: klipyGif.uri,
                coverUri: embed.external.thumb,
                title: embed.external.title,
                width: klipyGif.width,
                height: klipyGif.height,
            });
        } else {
            attachments.push({
                type: AttachmentType.Image,
                uri: embed.external.uri,
            });
        }
    }
    if (AppBskyEmbed.isVideo(embed)) {
        attachments.push({
            type: AttachmentType.Video,
            uri: embed.playlist,
            coverUri: resolveBskyVideoThumbnail(embed.thumbnail),
            width: embed.aspectRatio?.width,
            height: embed.aspectRatio?.height,
        });
    }
    const oembedUrl = AppBskyEmbed.isExternal(embed) ? embed.external.uri : undefined;
    return omitBy(
        {
            attachments,
            oembedUrl,
            asset: first(attachments),
        },
        isUndefined,
    );
}

function resolveRestrictions(gatedPost: AppBskyFeedDefs.ThreadgateView) {
    if (isBsky.feedThreadgate(gatedPost.record)) {
        const { allow } = gatedPost.record;
        if (!allow || !Array.isArray(allow)) return [RestrictionType.Everyone];
        if (allow.length === 0) return [RestrictionType.Nobody];

        return compact(
            allow.map((rule) => {
                if (isBsky.feedThreadgateFollowingRule(rule)) {
                    return RestrictionType.OnlyPeopleYouFollow;
                }
                if (isBsky.feedThreadgateFollowerRule(rule)) {
                    return RestrictionType.YouFollower;
                }
                if (isBsky.feedThreadgateMentionRule(rule)) {
                    return RestrictionType.MentionedProfiles;
                }

                return null;
            }),
        );
    }

    return [RestrictionType.Everyone];
}

function formatBskyPostView(original: AppBskyFeedDefs.PostView): Post {
    const record = (
        isBsky.feedPost(original.record) ? original.record : { text: '', langs: ['en'] }
    ) as AppBskyFeedPost.Main;
    const createdAt = original.indexedAt;

    const moderationLabels = original.labels?.filter((label) => ['porn', 'sexual', 'nudity'].includes(label.val));
    const moderationLabel = first(moderationLabels);

    const post: Post = {
        publicationId: original.cid,
        postId: PostAtUri.from(original.uri).toId(),
        type: PostType.Post,
        source: Source.Bsky,
        canQuote: original.viewer?.embeddingDisabled !== true,
        restrictions: original.threadgate ? resolveRestrictions(original.threadgate) : undefined,
        author: formatBskyProfile(original.author),
        stats: {
            reactions: original.likeCount ?? 0,
            comments: original.replyCount ?? 0,
            mirrors: original.repostCount ?? 0,
            quotes: original.quoteCount ?? 0,
        },
        hasLiked: !!original.viewer?.like,
        hasMirrored: !!original.viewer?.repost,
        timestamp: createdAt && typeof createdAt === 'string' ? new Date(createdAt).getTime() : Date.now(),
        metadata: {
            locale: record.langs?.[0] ?? 'en',
            contentURI: original.uri,
            content: {
                content: record.text,
                ...formatBskyMedia(original.embed),
            },
        },
        moderator: moderationLabel ? formatBskyModeratorProfile(moderationLabel.src) : undefined,
        moderationReasons: moderationLabels?.map((label) => label.val),
        isModerated: !!moderationLabel,
    };
    if (isBsky.feedPost(original.record)) {
        const { contentArr, mentions, oembedUrls } = [
            ...new RichText({ text: record.text, facets: record.facets }).segments(),
        ].reduce<{
            mentions: Profile[];
            oembedUrls: string[];
            contentArr: string[];
        }>(
            (acc, segment) => {
                acc.contentArr.push(segment.isLink() && segment.link?.uri ? segment.link.uri : segment.text);
                if (segment.isLink() && segment.link?.uri) {
                    acc.oembedUrls.push(segment.link.uri);
                }
                if (segment.isMention() && segment.mention?.did) {
                    const handle = segment.text.replace(/^@/, '');

                    acc.mentions.push({
                        ...createDummyProfile(Source.Bsky),
                        profileId: segment.mention.did,
                        displayName: handle,
                        handle,
                        fullHandle: handle,
                    });
                }
                return acc;
            },
            {
                mentions: [],
                oembedUrls: [],
                contentArr: [],
            },
        );

        const lastOembedUrl = oembedUrls[oembedUrls.length - 1];
        const fireflyArticleUrl = lastOembedUrl && isFireflyPostUrl(lastOembedUrl) ? lastOembedUrl : undefined;
        const filteredOembedUrls = fireflyArticleUrl ? initial(oembedUrls) : oembedUrls;

        const content = contentArr.join(' ');

        post.fireflyArticleUrl = fireflyArticleUrl;
        post.mentions = mentions;
        post.metadata.content = {
            ...formatBskyMedia(original.embed),
            content,
            oembedUrls: filteredOembedUrls,
            oembedUrl: first(filteredOembedUrls),
        };
        if (record.reply?.parent.uri) {
            post.parentPostId = record.reply.parent.cid;
            post.parentContentURI = record.reply.parent.uri;
        }
        if (record.reply?.root.uri) {
            post.rootPostId = record.reply.root.cid;
            post.rootContentURI = record.reply.root.uri;
        }
    }
    return post;
}

// A quoted record keeps its media in `embeds`, not `embed` like a PostView.
function formatBskyViewRecord(original: AppBskyEmbedRecord.ViewRecord) {
    return formatBskyPostView({
        ...original,
        record: original.value,
        embed: first(original.embeds),
        $type: BskyType.FeedPostView,
    } as AppBskyFeedDefs.PostView);
}

function formatBskyViewRecordWithMedia(post: Post, original: AppBskyEmbedRecordWithMedia.View) {
    return produce(post, (draft) => {
        if (AppBskyRecord.isEmbedRecord(original.record.record)) {
            draft.quoteOn = formatBskyViewRecord(original.record.record);
            draft.parentPostId = draft.quoteOn.postId;
            draft.parentContentURI = draft.quoteOn.metadata.contentURI;
            draft.rootPostId = draft.quoteOn.postId;
            draft.rootContentURI = draft.quoteOn.metadata.contentURI;
        }
        if (draft.metadata.content) {
            draft.metadata.content = {
                ...post.metadata.content,
                ...formatBskyMedia(original.media),
            };
        }
        return draft;
    });
}

export function formatBskyPost(original: AppBskyFeedDefs.PostView) {
    let post: Post = formatBskyPostView(original);
    if (isBsky.embedRecordView(original.embed) && isBsky.embedRecordViewRecord(original.embed.record)) {
        post.type = PostType.Quote;
        post.quoteOn = formatBskyViewRecord(original.embed.record);
    }
    if (isBsky.embedRecordWithMediaView(original.embed)) {
        post.type = PostType.Quote;
        post = formatBskyViewRecordWithMedia(post, original.embed);
    }
    return post;
}

function isReplyRef(reply: unknown): reply is AppBskyFeedDefs.ReplyRef {
    return !!reply && typeof reply === 'object' && 'parent' in reply && 'root' in reply;
}

export function formatBskyFeedPost(original: AppBskyFeedDefs.FeedViewPost | AppBskyFeedDefs.ThreadViewPost): Post {
    let post: Post = formatBskyPostView(original.post);
    if (AppBskyFeed.isThreadViewPost(original) && AppBskyFeed.isThreadViewPost(original.parent)) {
        post.type = PostType.Comment;
        post.commentOn = formatBskyFeedPost(original.parent);
        post.parentPostId = original.parent.post.cid;
        post.parentContentURI = original.parent.post.uri;
    }
    if (
        'reply' in original &&
        isReplyRef(original.reply) &&
        AppBskyFeed.isPostView(original.reply.parent) &&
        AppBskyFeed.isPostView(original.reply.root)
    ) {
        post.type = PostType.Comment;
        post.commentOn = formatBskyPostView(original.reply.parent);
        post.root = formatBskyPostView(original.reply.root);
        post.parentPostId = original.reply.parent.cid;
        post.parentContentURI = original.reply.parent.uri;
        post.rootPostId = original.reply.root.cid;
        post.rootContentURI = original.reply.root.uri;
    }
    if ('reason' in original) {
        post.type = PostType.Mirror;
        post.mirrorOn = formatBskyPostView(original.post);
        if (AppBskyFeed.isReasonRepost(original.reason)) {
            post.reporter = formatBskyProfile(original.reason.by);
            post.hasMirrored = post.reporter.profileId === getSessionFromStorage(SessionType.Bsky)?.profileId;
        }

        return post;
    }
    if (isBsky.embedRecordView(original.post.embed) && isBsky.embedRecordViewRecord(original.post.embed.record)) {
        post.type = PostType.Quote;
        post.quoteOn = formatBskyViewRecord(original.post.embed.record);
        post.parentPostId = post.quoteOn.publicationId;
        post.parentContentURI = post.quoteOn.metadata.contentURI;
        post.rootPostId = post.quoteOn.postId;
        post.rootContentURI = post.quoteOn.metadata.contentURI;
    }
    if (isBsky.embedRecordWithMediaView(original.post.embed)) {
        post.type = PostType.Quote;
        post = formatBskyViewRecordWithMedia(post, original.post.embed);
    }
    return post;
}

function formatBskyThreadParentPosts(thread: AppBskyFeedDefs.ThreadViewPost, posts: Post[] = []): Post[] {
    if (!thread.parent || !isBsky.feedThreadViewPost(thread.parent)) {
        return thread.post ? [formatBskyPostView(thread.post), ...posts] : posts;
    }
    const post = formatBskyPostView(thread.post);
    post.type = PostType.Comment;
    return formatBskyThreadParentPosts(thread.parent, [post, ...posts]);
}

function formatBskyThreadReplyPosts(
    keyPost: AppBskyFeedDefs.PostView,
    thread: AppBskyFeedDefs.ThreadViewPost,
    posts: Post[] = [],
): Post[] {
    if (!thread.replies) return posts;
    const reply = thread.replies.find(
        (reply) => isBsky.feedThreadViewPost(reply) && reply.post.author.did === keyPost.author.did,
    );
    if (!reply || !isBsky.feedThreadViewPost(reply)) return posts;
    const post = formatBskyPostView(reply.post);
    post.type = PostType.Comment;
    return formatBskyThreadReplyPosts(keyPost, reply, [...posts, post]);
}

/**
 * Converts a thread of posts from the Bluesky platform, originally in a linked list structure,
 * into a formatted array of post objects.
 */
export function formatBskyThreadPosts(thread: AppBskyFeedDefs.ThreadViewPost): Post[] {
    const parentPosts = formatBskyThreadParentPosts(thread);
    const posts = formatBskyThreadReplyPosts(thread.post, thread, parentPosts);
    return posts.map((post, i, arr) => {
        if (i === 0) return post;
        post.root = arr[0];
        post.commentOn = arr[i - 1];
        return post;
    });
}
