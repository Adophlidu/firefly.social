import { PostType, Source, SourceInURL } from '@dimensiondev/enums';
import { toInteger } from 'lodash-es';

import { MAX_IMAGE_SIZE_PER_POST, MAX_IMAGE_SIZE_PRO_PER_POST } from '#/constants/limitation.js';
import { readChars } from '#/helpers/chars.js';
import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { isHomeChannel } from '#/helpers/isSameChannel.js';
import { createS3MediaObject, resolveImageUrl, resolveVideoUrl } from '#/helpers/resolveMediaObjectUrl.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { assertLoggedIn } from '#/providers/base/assertLoggedIn.js';
import { getFarcasterMediaObjects } from '#/providers/farcaster/getFarcasterMediaObjects.js';
import { FarcasterPollProvider } from '#/providers/farcaster/Poll.js';
import { farcasterSocialMediaProvider } from '#/providers/farcaster/SocialMedia.js';
import type { Poll } from '#/providers/types/Poll.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { createPostTo } from '#/services/createPostTo.js';
import { uploadAndConvertToM3u8 } from '#/services/uploadAndConvertToM3u8.js';
import { uploadToS3 } from '#/services/uploadToS3.js';
import type { MediaObject, PostFunctionParams } from '#/types/compose.js';

export async function postToFarcaster({ type, compositePost, keepPostLinks, signal }: PostFunctionParams) {
    const { chars, parentPost, images, videos, postId, channel, poll } = compositePost;

    const farcasterPostId = postId.Farcaster;
    const farcasterParentPost = parentPost.Farcaster;
    const sourceName = resolveSourceName(Source.Farcaster);

    // already posted to farcaster
    if (farcasterPostId) return;

    // login required
    const farcasterProfile = getCurrentProfileFromStorage(Source.Farcaster);
    assertLoggedIn(farcasterProfile, sourceName);

    const maxImageConfig = farcasterProfile.isProUser ? MAX_IMAGE_SIZE_PRO_PER_POST : MAX_IMAGE_SIZE_PER_POST;
    const composeDraft = (postType: PostType, images: MediaObject[], videos: MediaObject[], polls?: Poll[]) => {
        if (
            images.some((image) => !resolveImageUrl(Source.Farcaster, image)) ||
            videos.some((video) => !resolveVideoUrl(Source.Farcaster, video))
        ) {
            throw new Error('There are images or videos that were not uploaded successfully.');
        }

        const currentChannel = channel[Source.Farcaster];
        const mediaObjects = getFarcasterMediaObjects(compositePost, {
            images,
            videos,
            polls: polls || [],
        });

        return {
            publicationId: '',
            type: postType,
            postId: '',
            source: Source.Farcaster,
            author: farcasterProfile,
            metadata: {
                locale: '',
                content: {
                    content: readChars({ chars, strategy: 'both', source: Source.Farcaster, keepPostLinks }),
                },
                rpPayload: compositePost.rpPayload,
            },
            mediaObjects: mediaObjects.slice(0, maxImageConfig[Source.Farcaster]),
            commentOn: type === 'reply' && farcasterParentPost ? farcasterParentPost : undefined,
            parentChannelKey: isHomeChannel(currentChannel) ? undefined : currentChannel?.id,
            parentChannelUrl: isHomeChannel(currentChannel) ? undefined : currentChannel?.parentUrl,
        } satisfies Post;
    };

    const postTo = createPostTo(Source.Farcaster, {
        uploadImages: () => {
            return Promise.all(
                images.map(async (media) => {
                    if (resolveImageUrl(Source.Farcaster, media)) return media;
                    return createS3MediaObject(await uploadToS3(media.file, SourceInURL.Farcaster), media);
                }),
            );
        },
        uploadVideos: () => {
            return Promise.all(
                videos.map(async (media) => {
                    return createS3MediaObject(
                        await uploadAndConvertToM3u8(media.file, SourceInURL.Farcaster, signal),
                        media,
                    );
                }),
            );
        },
        uploadPolls: async () => {
            if (!poll) return [];
            const pollStub = await FarcasterPollProvider.createPoll(
                poll,
                readChars({ chars, strategy: 'both', source: Source.Farcaster, keepPostLinks }),
            );
            return [pollStub];
        },
        compose: async (images, videos, polls) => {
            return farcasterSocialMediaProvider.publishPost(composeDraft(PostType.Post, images, videos, polls));
        },
        reply: async (images, videos, polls) => {
            if (!farcasterParentPost) throw new Error('No parent post found.');
            // for farcaster, post id is read from post.commentOn.postId
            return farcasterSocialMediaProvider.commentPost('', composeDraft(PostType.Comment, images, videos, polls));
        },
        quote: async (images, videos, polls) => {
            if (!farcasterParentPost) throw new Error('No parent post found.');
            return farcasterSocialMediaProvider.quotePost(
                farcasterParentPost.postId,
                composeDraft(PostType.Quote, images, videos, polls),
                toInteger(farcasterParentPost.author.profileId),
            );
        },
    });

    return postTo(type, compositePost);
}
