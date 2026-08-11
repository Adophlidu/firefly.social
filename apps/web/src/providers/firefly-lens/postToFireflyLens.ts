import { Source, SourceInURL } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { first } from 'lodash-es';

import { HOME_CLUB } from '#/constants/channel.js';
import { readChars } from '#/helpers/chars.js';
import { createDummyPost } from '#/helpers/createDummyPost.js';
import { detectMentionsForLens } from '#/helpers/detectMentions.js';
import { createS3MediaObject, resolveImageUrl, resolveVideoUrl } from '#/helpers/resolveMediaObjectUrl.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { assertLoggedIn } from '#/providers/base/assertLoggedIn.js';
import { commentFireflyLensPost } from '#/providers/firefly-lens/commentFireflyLensPost.js';
import { ensureFireflyLensGroupMembership } from '#/providers/firefly-lens/ensureFireflyLensGroupMembership.js';
import { fetchFireflyLensSession } from '#/providers/firefly-lens/fetchFireflyLensSession.js';
import { publishFireflyLensPost } from '#/providers/firefly-lens/publishFireflyLensPost.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';
import { resolveLensGroupAddressForSilentJoin } from '#/providers/lens/ensureLensGroupMembership.js';
import { getLensProfileById } from '#/providers/lens/getLensProfileById.js';
import { GroveStorageProvider } from '#/providers/lens/Grove.js';
import { createLensPostMetadata, createPayloadAttachments } from '#/providers/lens/postToLens.js';
import type { Channel } from '#/providers/types/SocialMedia.js';
import { createPostTo } from '#/services/createPostTo.js';
import { uploadAndConvertToM3u8 } from '#/services/uploadAndConvertToM3u8.js';
import { uploadToS3 } from '#/services/uploadToS3.js';
import type { PostFunctionParams } from '#/types/compose.js';

function resolveValidChannel(channel: Channel | null) {
    return channel && channel?.id !== HOME_CLUB.id ? channel : undefined;
}

/**
 * Publish Orb/FIFA comments as the Firefly Social Account — a standalone
 * counterpart to `postToLens.ts` sharing only the account-agnostic "fundamental
 * facilities" (metadata building, media upload). It never reads or writes
 * `useLensProfileStore`/`lensSessionHolder`; the session is fetched fresh from
 * `GET /v2/lens_account/account` every call (same simple request the Firefly
 * Lens store itself hydrates from), never a Privy-managed recovery.
 *
 * Only `compose` (root Orb comment) and `reply` (nested reply) are supported —
 * the two Orb/FIFA entry points (`openOrbCommentCompose`, `OrbCommentCell`'s
 * reply flow). Quoting/polling an Orb comment isn't a product surface.
 */
export async function postToFireflyLens({ type, compositePost, keepPostLinks, signal }: PostFunctionParams) {
    const { chars, images, postId, parentPost, videos, channel, restriction, lpt1Tags, lpt1Attributes } = compositePost;

    const lensPostId = postId.Lens;
    const lensParentPost = parentPost.Lens;
    const sourceName = resolveSourceName(Source.Lens);

    // already posted
    if (lensPostId) return;

    const session = await fetchFireflyLensSession();
    assertLoggedIn(session, sourceName);
    if (fireflyLensSessionHolder.session?.profileId !== session.profileId) {
        await fireflyLensSessionHolder.resumeSession(session);
    }
    const profileId = session.profileId;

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

            const groupAddress = resolveLensGroupAddressForSilentJoin(
                { origin: 'force_restore', profile: { profileType: 'AccountManaged' } },
                lensChannel,
            );
            if (groupAddress) await ensureFireflyLensGroupMembership(profileId, groupAddress);

            const profile = await getLensProfileById(profileId);
            const title = `Post by #${profile.handle}`;
            const metadata = createLensPostMetadata(
                {
                    title,
                    content: readChars({ chars: newChars, strategy: 'both', source: Source.Lens, keepPostLinks }),
                    tags: lpt1Tags,
                    attributes: lpt1Attributes,
                },
                await createPayloadAttachments(images, video),
            );
            const contentURI = await GroveStorageProvider.uploadJson(metadata);
            return publishFireflyLensPost({
                publicationId: '',
                postId: metadata.lens.id,
                author: profile,
                metadata: {
                    locale: metadata.lens.locale,
                    contentURI: contentURI.uri,
                    content: null,
                },
                source: Source.Lens,
                restrictions: [restriction],
                channel: resolveValidChannel(lensChannel),
            });
        },
        async reply(images, videos) {
            if (!lensParentPost) throw new Error('No parent post found.');
            const video = first(videos) ?? null;
            const profile = await getLensProfileById(profileId);
            const title = `Post by #${profile.handle}`;
            const metadata = createLensPostMetadata(
                {
                    title,
                    content: readChars({ chars: newChars, strategy: 'both', source: Source.Lens, keepPostLinks }),
                    tags: lpt1Tags,
                    attributes: lpt1Attributes,
                },
                await createPayloadAttachments(images, video),
            );
            const contentURI = await GroveStorageProvider.uploadJson(metadata);
            return commentFireflyLensPost(lensParentPost.postId, createDummyPost(Source.Lens, contentURI.uri));
        },
        quote() {
            throw new Error('Quoting an Orb/FIFA comment is not supported.');
        },
    });

    return postTo(type, compositePost);
}
