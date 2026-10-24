import type { RestrictionType } from '@dimensiondev/enums';
import { Source, SourceInURL } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { first } from 'lodash-es';

import { HOME_CLUB } from '#/constants/channel.js';
import { readChars } from '#/helpers/chars.js';
import { createDummyPost } from '#/helpers/createDummyPost.js';
import { detectMentionsForLens } from '#/helpers/detectMentions.js';
import { getUserLocale } from '#/helpers/getUserLocale.js';
import { createS3MediaObject, resolveImageUrl, resolveVideoUrl } from '#/helpers/resolveMediaObjectUrl.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { uploadVideoCover } from '#/helpers/uploadVideoCover.js';
import { assertLoggedIn } from '#/providers/base/assertLoggedIn.js';
import {
    ensureLensGroupMembership,
    resolveLensGroupAddressForSilentJoin,
} from '#/providers/lens/ensureLensGroupMembership.js';
import { getLensProfileById } from '#/providers/lens/getLensProfileById.js';
import { GroveStorageProvider } from '#/providers/lens/Grove.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { MediaImage, MediaImageMimeType, MediaVideoMimeType } from '#/providers/lens/metadata/post/Base.js';
import { image } from '#/providers/lens/metadata/post/Image.js';
import { link } from '#/providers/lens/metadata/post/Link.js';
import { textOnly } from '#/providers/lens/metadata/post/TextOnly.js';
import { video } from '#/providers/lens/metadata/post/Video.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import { lensSocialMediaProvider } from '#/providers/lens/SocialMedia.js';
import { createPollPost } from '#/providers/orb/createPollPost.js';
import type { CompositePoll } from '#/providers/types/Poll.js';
import type { Channel } from '#/providers/types/SocialMedia.js';
import { createPostTo } from '#/services/createPostTo.js';
import { uploadAndConvertToM3u8 } from '#/services/uploadAndConvertToM3u8.js';
import { uploadToS3 } from '#/services/uploadToS3.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';
import type { MediaObject, PostFunctionParams } from '#/types/compose.js';

interface BaseMetadata {
    title: string;
    content: string;
    tags?: string[];
    attributes?: MetadataAttribute[];
}

interface Attachments {
    image?: {
        item: string;
        type: string;
    };
    video?: {
        item: string;
        type: string;
        duration?: number;
        cover?: string;
    };
    attachments: Array<{
        item: string;
        type: string;
        /** cover url */
        cover?: string;
    }>;
}

export async function createPayloadAttachments(
    images: MediaObject[],
    video: MediaObject | null,
): Promise<Attachments | undefined> {
    if (
        images.some((image) => !resolveImageUrl(Source.Lens, image)) ||
        (video && !resolveVideoUrl(Source.Lens, video))
    ) {
        throw new Error('There are images or videos that were not uploaded successfully.');
    }

    const imagesWithIPFS = images as Array<Required<MediaObject>>;
    const videoWithIPFS = video as Required<MediaObject> | null;

    const cover = videoWithIPFS ? await uploadVideoCover(videoWithIPFS) : undefined;

    return imagesWithIPFS.length > 0 || !!videoWithIPFS
        ? {
              attachments: videoWithIPFS
                  ? [
                        {
                            type: videoWithIPFS.mimeType,
                            item: resolveVideoUrl(Source.Lens, videoWithIPFS),
                            cover,
                        },
                    ]
                  : imagesWithIPFS.map((image) => ({
                        type: image.mimeType,
                        item: resolveImageUrl(Source.Lens, image),
                        cover: resolveImageUrl(Source.Lens, imagesWithIPFS[0]),
                    })),
              ...(videoWithIPFS
                  ? {
                        video: {
                            type: videoWithIPFS.mimeType,
                            item: resolveVideoUrl(Source.Lens, videoWithIPFS),
                            cover,
                        },
                    }
                  : {
                        image: {
                            type: imagesWithIPFS[0].mimeType,
                            item: resolveImageUrl(Source.Lens, imagesWithIPFS[0]),
                        },
                    }),
          }
        : undefined;
}

/**
 * Lens metadata puts the main media in `image`/`video` and only the *other*
 * media in `attachments`. Listing the main item in both makes clients that
 * don't dedupe (Orb, the Firefly v2 feed endpoints) render it twice, and the
 * schema rejects an empty array (`.min(1)`), so omit `attachments` when the
 * main item was the only one.
 */
function toOtherAttachments(attachments: Attachments['attachments'], mainItem: string): MediaImage[] | undefined {
    const mainIndex = attachments.findIndex((attachment) => attachment.item === mainItem);
    const others = attachments.filter((_, index) => index !== mainIndex);
    if (!others.length) return undefined;
    return others.map<MediaImage>((attachment) => ({
        item: attachment.item,
        type: attachment.type as MediaImageMimeType,
    }));
}

export function createLensPostMetadata(metadata: BaseMetadata, attachments?: Attachments, sharingLink?: string) {
    const localBaseMetadata = {
        id: crypto.randomUUID(),
        locale: getUserLocale(),
    };

    const baseMetadata = {
        title: metadata.title,
        content: metadata.content || undefined,
        // The Lens schema requires `attributes` to be non-empty when present
        // (`.array().min(1).optional()`); an empty array fails validation, so
        // coerce empty tags/attributes to undefined (omit) — this also covers
        // normal posts whose `lpt1Tags`/`lpt1Attributes` seed to EMPTY_LIST.
        tags: metadata.tags?.length ? metadata.tags : undefined,
        attributes: metadata.attributes?.length ? metadata.attributes : undefined,
    };

    if (attachments) {
        if (attachments.image) {
            return image({
                ...baseMetadata,
                ...localBaseMetadata,
                image: {
                    item: attachments.image.item,
                    type: attachments.image.type as MediaImageMimeType,
                },
                attachments: toOtherAttachments(attachments.attachments, attachments.image.item),
            });
        }

        if (attachments.video) {
            return video({
                ...baseMetadata,
                ...localBaseMetadata,
                video: {
                    item: attachments.video.item,
                    type: attachments.video.type as MediaVideoMimeType,
                    duration: attachments.video.duration,
                },
                attachments: toOtherAttachments(attachments.attachments, attachments.video.item),
            });
        }
    }

    if (sharingLink) {
        return link({
            ...baseMetadata,
            ...localBaseMetadata,
            sharingLink,
            attachments: attachments?.attachments.map<MediaImage>((attachment) => ({
                item: attachment.item,
                type: attachment.type as MediaImageMimeType,
            })),
        });
    }

    return textOnly({
        ...baseMetadata,
        ...localBaseMetadata,
        content: baseMetadata.content || '',
    });
}

function resolveValidChannel(channel: Channel | null) {
    return channel && channel?.id !== HOME_CLUB.id ? channel : undefined;
}

async function publishPostForLens(
    profileId: string,
    content: string,
    images: MediaObject[],
    video: MediaObject | null,
    channel: Channel | null,
    poll: CompositePoll | null,
    restrictions?: RestrictionType[],
    tags?: string[],
    attributes?: MetadataAttribute[],
) {
    if (poll) {
        const result = await createPollPost(content, poll);
        return result;
    }

    const profile = await getLensProfileById(profileId);
    const title = `Post by #${profile.handle}`;
    const metadata = createLensPostMetadata(
        {
            title,
            content,
            tags,
            attributes,
        },
        await createPayloadAttachments(images, video),
    );

    const contentURI = await GroveStorageProvider.uploadJson(metadata);
    const publicationId = await lensSocialMediaProvider.publishPost({
        publicationId: '',
        postId: metadata.lens.id,
        author: profile,
        metadata: {
            locale: metadata.lens.locale,
            contentURI: contentURI.uri,
            content: null,
        },
        source: Source.Lens,
        restrictions,
        channel: resolveValidChannel(channel),
    });
    return publicationId;
}

async function commentPostForLens(
    profileId: string,
    postId: string,
    content: string,
    images: MediaObject[],
    video: MediaObject | null,
    channel: Channel | null,
    tags?: string[],
    attributes?: MetadataAttribute[],
) {
    const profile = await getLensProfileById(profileId);

    const title = `Post by #${profile.handle}`;
    const metadata = createLensPostMetadata(
        {
            title,
            content,
            tags,
            attributes,
        },
        await createPayloadAttachments(images, video),
    );

    const contentURI = await GroveStorageProvider.uploadJson(metadata);
    return lensSocialMediaProvider.commentPostWithSignless(
        postId,
        {
            ...createDummyPost(Source.Lens, contentURI.uri),
        },
        profile.signless,
    );
}

async function quotePostForLens(
    profileId: string,
    postId: string,
    content: string,
    images: MediaObject[],
    video: MediaObject | null,
    channel: Channel | null,
    restrictions?: RestrictionType[],
    tags?: string[],
    attributes?: MetadataAttribute[],
) {
    const profile = await getLensProfileById(profileId);

    const title = `Post by #${profile.handle}`;
    const metadata = createLensPostMetadata(
        {
            title,
            content,
            tags,
            attributes,
        },
        await createPayloadAttachments(images, video),
    );

    const contentURI = await GroveStorageProvider.uploadJson(metadata);
    const post = await lensSocialMediaProvider.quotePost(postId, {
        ...createDummyPost(Source.Lens, contentURI.uri),
        restrictions,
        channel: resolveValidChannel(channel),
    });
    return post;
}

export async function postToLens({ type, compositePost, keepPostLinks, signal }: PostFunctionParams) {
    const { chars, images, postId, parentPost, videos, poll, channel, restriction, lpt1Tags, lpt1Attributes } =
        compositePost;

    const lensPostId = postId.Lens;
    const lensParentPost = parentPost.Lens;
    const sourceName = resolveSourceName(Source.Lens);

    // already posted to lens
    if (lensPostId) return;

    // login required — read the authoritative current session from the in-memory
    // store (not localStorage) so a just-switched account is honored immediately.
    const lensProfileState = useLensProfileStore.getState();
    const currentSession = lensProfileState.currentProfileSession as LensSession | null;
    assertLoggedIn(currentSession, sourceName);
    const currentAccount = lensProfileState.accounts.find((account) =>
        isSameEthereumAddress(account.profile.profileId, currentSession.profileId),
    );

    // Keep the session holder aligned with the account the compose UI shows as current.
    // Steady state: already match -> no-op.
    if (lensSessionHolder.session?.profileId !== currentSession.profileId) {
        await lensSessionHolder.resumeSession(currentSession);
    }
    const profileId = currentSession.profileId;

    const newChars = (await runInSafeAsync(() => detectMentionsForLens(chars))) || chars;

    const postTo = createPostTo(Source.Lens, {
        uploadImages() {
            return Promise.all(
                images.map(async (media) => {
                    if (resolveImageUrl(Source.Lens, media)) return media;
                    return createS3MediaObject(await uploadToS3(media.file, SourceInURL.Lens), media);
                }),
            );
        },
        uploadVideos() {
            return Promise.all(
                videos.map(async (media) => {
                    if (resolveVideoUrl(Source.Lens, media)) return media;
                    return createS3MediaObject(
                        await uploadAndConvertToM3u8(media.file, SourceInURL.Lens, signal),
                        media,
                    );
                }),
            );
        },
        async compose(images, videos) {
            const video = first(videos) ?? null;
            const lensChannel = channel[Source.Lens];
            // Orb (LPT-1) comments publish as a root post into the WorldCup2026
            // group feed, which is group-gated. Silently join the group first so
            // the post doesn't fail with FeedGroupGatedNotAMember.
            // Gated on the feed id so normal channel posts are untouched.
            const groupAddress = resolveLensGroupAddressForSilentJoin(currentAccount, lensChannel);
            if (groupAddress) await ensureLensGroupMembership(profileId, groupAddress);
            return publishPostForLens(
                profileId,
                readChars({ chars: newChars, strategy: 'both', source: Source.Lens, keepPostLinks }),
                images,
                video,
                lensChannel,
                poll,
                [restriction],
                lpt1Tags,
                lpt1Attributes,
            );
        },
        reply(images, videos) {
            if (!lensParentPost) throw new Error('No parent post found.');
            const video = first(videos) ?? null;
            return commentPostForLens(
                profileId,
                lensParentPost.postId,
                readChars({ chars: newChars, strategy: 'both', source: Source.Lens, keepPostLinks }),
                images,
                video,
                channel[Source.Lens],
                lpt1Tags,
                lpt1Attributes,
            );
        },
        quote(images, videos) {
            if (!lensParentPost) throw new Error('No parent post found.');
            const video = first(videos) ?? null;
            return quotePostForLens(
                profileId,
                lensParentPost.postId,
                readChars({ chars: newChars, strategy: 'both', source: Source.Lens, keepPostLinks }),
                images,
                video,
                channel[Source.Lens],
                [restriction],
                lpt1Tags,
                lpt1Attributes,
            );
        },
    });

    return postTo(type, compositePost);
}
