import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { SessionType, Source } from '@dimensiondev/enums';
import { delay } from '@dimensiondev/utils/delay';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { plural, t } from '@lingui/core/macro';
import { compact, difference, first } from 'lodash-es';

import { LensClubGatedError, PostFailedError } from '#/constants/error.js';
import { closeSnackbar } from '#/controllers/openSnackbar.js';
import {
    enqueueErrorsMessage,
    enqueueSuccessMessage,
    enqueueWarningMessage,
    MessageKey,
} from '#/helpers/enqueueMessage.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { getThreadFailedAt } from '#/helpers/getThreadFailedAt.js';
import { resolveClubGatedMessage } from '#/helpers/resolveClubGatedMessage.js';
import { resolveSourceName, resolveSourcesName } from '#/helpers/resolveSourceName.js';
import { captureComposeEvent } from '#/providers/telemetry/captureComposeEvent.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { crossPost } from '#/services/crossPost.js';
import { reportCrossedPost } from '#/services/reportCrossedPost.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import type { CompositePost } from '#/types/compose.js';

interface CrossPostThreadOptions {
    progressCallback?: (progress: number) => void;
    isRetry?: boolean;
    signal?: AbortSignal;
}

function shouldCrossPost(index: number, post: CompositePost) {
    return SORTED_SOCIAL_SOURCES.some(
        (x) => post.availableSources.includes(x) && !post.postId[x] && !post.parentPost[x],
    );
}

async function getParentPostById(source: SocialSource, postId: string, contentURI?: string) {
    if (!postId) throw new Error(`Failed to get parent post by id: ${postId}.`);

    switch (source) {
        case Source.Farcaster: {
            // in a thread, posts will sometimes be lost if we post too quickly
            await delay(3000);

            // the hub might be delay in updating the post
            const mock = { postId, author: {} } as unknown as Post;

            const session = getSessionFromStorage(SessionType.Farcaster);
            if (!session?.profileId) throw new Error('Farcaster profileId is missing.');

            // fc should have profileId for replying
            mock.author.profileId = session.profileId;

            return mock;
        }
        case Source.Lens:
            await delay(1000);
            return { postId } as unknown as Post;
        case Source.Twitter:
            return { postId } as unknown as Post;
        case Source.Bsky:
            await delay(1000);
            return { postId, metadata: { contentURI }, publicationId: postId } as unknown as Post;
        default:
            safeUnreachable(source);
            return null;
    }
}

async function recompositePost(index: number, post: CompositePost, posts: CompositePost[]) {
    if (index === 0) return post;

    // reply to the previous published post in thread
    const previousPost = posts[index - 1];

    const all: Array<Promise<Post | null>> = [];

    SORTED_SOCIAL_SOURCES.forEach((x) => {
        const parentPostId = previousPost.postId[x];

        if (post.availableSources.includes(x) && parentPostId && !post.parentPost[x]) {
            all.push(getParentPostById(x, parentPostId, previousPost.postContentURI?.[x] ?? ''));
        } else {
            all.push(Promise.resolve(null));
        }
    });

    const allSettled = await Promise.allSettled(all);

    return {
        ...post,
        parentPost: Object.fromEntries(
            SORTED_SOCIAL_SOURCES.map((x, i) => {
                const settled = allSettled[i];
                const fetchedPost = settled.status === 'fulfilled' ? settled.value : null;
                return [x, post.parentPost[x] ?? fetchedPost];
            }),
        ) as Record<Source, Post | null>,
    } satisfies CompositePost;
}

export async function crossPostThread({ progressCallback, isRetry = false, signal }: CrossPostThreadOptions = {}) {
    const { posts } = useComposeStateStore.getState();
    if (posts.length === 1) throw new Error('A thread must have at least two posts.');

    progressCallback?.(0);

    closeSnackbar({ key: MessageKey.COMPOSE_ERROR_NOTIFICATION_KEY });
    closeSnackbar({ key: MessageKey.COMPOSE_CLUB_GATED_NOTIFICATION_KEY });

    for (const [index, _] of posts.entries()) {
        const { posts: allPosts } = useComposeStateStore.getState();

        // skip post when recover from error
        if (!shouldCrossPost(index, _)) continue;

        // reply to the previous published post in thread
        const post = await recompositePost(index, _, allPosts);
        await crossPost(index === 0 ? 'compose' : 'reply', post, {
            skipIfPublishedPost: true,
            skipIfNoParentPost: true,
            skipRefreshFeeds: index !== posts.length - 1,
            skipCheckPublished: true,
            skipReportCrossedPost: true,
            signal,
        });

        progressCallback?.((index + 1) / posts.length);
    }

    const { posts: updatedPosts } = useComposeStateStore.getState();

    // check publish result
    const failedAt = getThreadFailedAt(updatedPosts);

    if (failedAt.length) {
        // the first error on each platform
        const allErrors = SORTED_SOCIAL_SOURCES.map(
            (x) => updatedPosts.find((y) => y.postError[x])?.postError[x] ?? null,
        );

        // show success message if no error found on certain platform
        SORTED_SOCIAL_SOURCES.forEach((x, i) => {
            const error = allErrors[i];
            if (error) return;
            const rootPost = first(updatedPosts);
            if (!rootPost?.availableSources.includes(x)) return;
            if (!isRetry) {
                enqueueSuccessMessage(t`Your posts have published successfully on ${resolveSourceName(x)}.`);
            }
        });

        // Club-gated failures (Lens group gate) get the same "Join now" warning
        // as the single-post compose flow, instead of being folded into the
        // generic error toast (FW-7874).
        const clubGatedFailure = SORTED_SOCIAL_SOURCES.map((source, i) => ({ source, error: allErrors[i] })).find(
            (x): x is { source: SocialSource; error: LensClubGatedError } => x.error instanceof LensClubGatedError,
        );
        if (clubGatedFailure) {
            enqueueWarningMessage(resolveClubGatedMessage(clubGatedFailure.error.clubAddress), {
                key: MessageKey.COMPOSE_CLUB_GATED_NOTIFICATION_KEY,
            });
        }

        const remainingFailedAt = failedAt.filter((x) => x !== clubGatedFailure?.source);
        if (remainingFailedAt.length) {
            const firstPlatform = remainingFailedAt[0] ? resolveSourceName(remainingFailedAt[0]) : '';
            const secondPlatform = remainingFailedAt[1] ? resolveSourceName(remainingFailedAt[1]) : '';

            const message = plural(remainingFailedAt.length, {
                one: `Your posts failed to publish on ${firstPlatform} due to an error. Click 'Retry' to attempt posting again.`,
                two: `Your posts failed to publish on ${firstPlatform} and ${secondPlatform} due to an error. Click 'Retry' to attempt posting again.`,
                other: "Your posts failed to publish due to an error. Click 'Retry' to attempt posting again.",
            });

            enqueueErrorsMessage(message, {
                errors: compact(allErrors.filter((error) => !(error instanceof LensClubGatedError))),
                persist: true,
                key: MessageKey.COMPOSE_ERROR_NOTIFICATION_KEY,
            });
        }
    } else {
        enqueueSuccessMessage(t`Your posts have published successfully.`);
    }

    // report crossed posts thread
    updatedPosts.forEach(reportCrossedPost);

    // capture compose event
    const rootPost = first(updatedPosts);
    const availableSources = difference(rootPost?.availableSources ?? [], failedAt);

    if (rootPost && availableSources.length) {
        captureComposeEvent('compose', rootPost, {
            thread: updatedPosts,
            availableSources,
        });
    }

    if (failedAt.length) throw new PostFailedError(`Failed to post on: ${resolveSourcesName(failedAt)}.`);
}
