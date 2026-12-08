import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { FireflyPlatform, Source } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';
import dayjs from 'dayjs';
import { compact } from 'lodash-es';
import urlcat from 'urlcat';

import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { logger } from '#/libs/Logger.js';
import { reportPostCreation } from '#/providers/firefly/report/reportPostCreation.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';
import type { ReportCrossPostResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';
import type { CompositePost } from '#/types/compose.js';

interface Report {
    source: SocialSource;
    // client uuid for distinguishing logs
    relation_id: string;
    // in seconds
    post_time: number;
    post_id: string;
    // profile id in such platforms as Lens, Farcaster, etc.
    platform_id: string;
    ua_type: 'web' | 'ios' | 'android' | 'schedule:web' | 'schedule:ios' | 'schedule:android';
    // platform name
    platform: string;
}

const resolvePlatform = createLookupTableResolver<SocialSource, FireflyPlatform>(
    {
        [Source.Farcaster]: FireflyPlatform.Farcaster,
        [Source.Lens]: FireflyPlatform.Lens,
        [Source.Twitter]: FireflyPlatform.Twitter,
        [Source.Bsky]: FireflyPlatform.Bsky,
    },
    (source) => {
        throw new UnreachableError('source', source);
    },
);

function resolvePlatformType(post: CompositePost) {
    return compact(['text', post.videos.length ? 'video' : null, post.images.length ? 'image' : null]);
}

function resolveReportProfileId(source: SocialSource, post: CompositePost): string | undefined {
    if (source === Source.Lens && post.useFireflyLensAccount) {
        return (
            useFireflyLensProfileStore.getState().currentProfile?.profileId ??
            getCurrentProfileFromStorage(Source.FireflyLens)?.profileId ??
            fireflyLensSessionHolder.session?.profileId
        );
    }

    return getCurrentProfileFromStorage(source)?.profileId;
}

async function report(post: CompositePost) {
    // a post shared across multiple platforms will have the same relation ID
    const relationId = crypto.randomUUID();

    const reports = compact(
        SORTED_SOCIAL_SOURCES.map<Report | null>((x) => {
            const postId = post.postId[x];
            if (!postId) return null;

            const profileId = resolveReportProfileId(x, post);
            if (!profileId) return null;

            return {
                source: x,
                ua_type: 'web',
                relation_id: relationId,
                // TODO: post time of the original post
                post_time: dayjs(Date.now()).unix(),
                post_id: postId,
                // TODO: profile id of the author
                platform_id: profileId,
                platform: resolvePlatform(x),
            };
        }),
    );
    if (!reports.length) return;

    const allSettled = await Promise.allSettled(
        reports.map(async (x) => {
            await reportPostCreation(
                x.platform as FireflyPlatform,
                x.platform_id,
                resolvePlatformType(post),
                x.post_id,
                x.relation_id,
                {
                    content: Array.isArray(post.chars)
                        ? post.chars.map((char) => (typeof char === 'string' ? char : char.content)).join('')
                        : post.chars,
                },
            );
            return fireflySessionHolder.fetch<ReportCrossPostResponse>(
                urlcat(settings.FIREFLY_ROOT_URL, '/api/logpush'),
                {
                    method: 'POST',
                    body: JSON.stringify(x),
                },
                {
                    withSession: true,
                },
            );
        }),
    );

    allSettled.forEach((x, i) => {
        const source = reports[i].source;

        if (x.status === 'rejected') {
            logger.error(`[report]: occurs error when report ${source} post: ${post.postId[source]}`, x.reason);
        } else if (x.value?.code !== 0) {
            logger.error(`[report]: occurs error when report ${source} post: ${post.postId[source]}`, x.value?.error);
        } else {
            logger.info(`[report]: report ${source} post: ${post.postId[source]} successfully.`);
        }
    });
}

export async function reportCrossedPost(post: CompositePost) {
    requestIdleCallback(() => report(post));
}
