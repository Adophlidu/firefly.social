import { UNIFIED_NOTIFICATION_TYPES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { NotificationType, Source } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { type Draft, produce } from 'immer';
import { first, uniqBy } from 'lodash-es';

import { queryClient } from '#/configs/queryClient.js';
import { createProfileMutedQueryKey, resolveProfileMutedViewerSource } from '#/helpers/createProfileMutedQueryKey.js';
import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { toProfileId } from '#/helpers/isSameProfile.js';
import { patchNotificationQueryDataOnAuthor } from '#/helpers/patchNotificationQueryData.js';
import { type Matcher, patchPostQueryData } from '#/helpers/patchPostQueryData.js';
import type { ScheduleNotification, TipsNotification, UnifiedNotification } from '#/providers/types/Firefly.js';
import type { Notification, Profile } from '#/providers/types/SocialMedia.js';

interface PagesData {
    pages: Array<{ data: Profile[] }>;
}

export type ProfileAction = 'block' | 'mute';

export function setProfileActionStatus(
    source: SocialSource,
    profileId: string,
    status: boolean,
    action: ProfileAction,
) {
    const viewerContextKey = action === 'block' ? 'blocking' : 'muting';
    const matcher: Matcher = (post) => post?.author.profileId === profileId;
    patchPostQueryData(source, matcher, (draft) => {
        draft.author.viewerContext = { ...draft.author.viewerContext, [viewerContextKey]: status };
    });

    const profilesPatcher = (oldData: Draft<PagesData> | undefined) => {
        if (!oldData) return oldData;
        return produce(oldData, (draft) => {
            for (const page of draft.pages) {
                if (!page) continue;

                for (const profile of page.data) {
                    if (profile.profileId !== profileId) continue;
                    profile.viewerContext = { ...profile.viewerContext, [viewerContextKey]: status };
                }
            }
        });
    };

    queryClient.setQueriesData<Profile>({ queryKey: ['profile', source] }, (old) => {
        if (old?.profileId !== profileId) return old;
        return produce(old, (draft) => {
            draft.viewerContext = { ...draft.viewerContext, [viewerContextKey]: status };
        });
    });

    queryClient.setQueriesData<{ pages: Array<{ data: Notification[] }> }>({ queryKey: ['notifications'] }, (old) => {
        if (!old) return old;
        return produce(old, (draft) => {
            for (const page of draft.pages) {
                if (!page) continue;
                page.data = page.data.filter((notification) => {
                    if (
                        notification.type === NotificationType.Tips ||
                        notification.type === NotificationType.Schedule ||
                        notification.type === NotificationType.LikeSwap ||
                        // Copy/perps rows carry no profile to match.
                        notification.type === NotificationType.Copy ||
                        notification.type === NotificationType.PerpsFilled ||
                        notification.type === NotificationType.PerpsLiquidated ||
                        notification.type === NotificationType.PerpsNearLiq ||
                        notification.type === NotificationType.PerpsSl ||
                        notification.type === NotificationType.PerpsTp ||
                        notification.type === NotificationType.Announcement ||
                        UNIFIED_NOTIFICATION_TYPES.includes(notification.type as NotificationType)
                    )
                        return true;

                    type SocialNotification = Exclude<
                        Notification,
                        UnifiedNotification | TipsNotification | ScheduleNotification
                    >;
                    const item = notification as SocialNotification;
                    switch (notification.type) {
                        case NotificationType.Comment:
                            return (
                                (item as Extract<SocialNotification, { type: NotificationType.Comment }>).comment
                                    ?.author.profileId !== profileId
                            );
                        case NotificationType.Quote: {
                            const quote = item as Extract<SocialNotification, { type: NotificationType.Quote }>;
                            const post = [Source.Bsky, Source.Farcaster].includes(quote.source)
                                ? quote.quote
                                : quote.post;
                            return post?.author.profileId !== profileId;
                        }
                        case NotificationType.Mention:
                        case NotificationType.Act: {
                            const mention = item as Extract<
                                SocialNotification,
                                { type: NotificationType.Mention | NotificationType.Act }
                            >;
                            return !mention.post || mention.post.author.profileId !== profileId;
                        }
                        case NotificationType.Follow: {
                            const follow = item as Extract<SocialNotification, { type: NotificationType.Follow }>;
                            if (follow.followers.length > 1) return true;
                            return first(follow.followers)?.profileId !== profileId;
                        }
                        case NotificationType.Mirror: {
                            const mirror = item as Extract<SocialNotification, { type: NotificationType.Mirror }>;
                            const mirrors = uniqBy(mirror.mirrors, toProfileId);
                            if (mirrors.length > 1) return true;
                            return first(mirrors)?.profileId !== profileId;
                        }
                        case NotificationType.Reaction: {
                            const reaction = item as Extract<SocialNotification, { type: NotificationType.Reaction }>;
                            if (reaction.reactors.length > 1) return true;
                            return first(reaction.reactors)?.profileId !== profileId;
                        }
                        case NotificationType.LikeMatters:
                        case NotificationType.LikeMirror:
                        case NotificationType.LikeParagraph:
                        case NotificationType.LikeLimo:
                        case NotificationType.LikeBets:
                        case NotificationType.LikeDAO:
                        case NotificationType.PredictionReward:
                            return true;
                        default:
                            safeUnreachable(notification.type);
                            return true;
                    }
                });
            }
        });
    });

    patchNotificationQueryDataOnAuthor(source, (profile) => {
        if (profile.profileId === profileId) {
            profile.viewerContext = { ...profile.viewerContext, [viewerContextKey]: status };
        }
    });

    if (action === 'block') {
        queryClient.setQueryData(['profile-is-blocked', source, profileId], status);
    } else {
        queryClient.setQueriesData<boolean>({ queryKey: ['profile-is-muted', source, profileId] }, status);
        const viewerProfile = getCurrentProfileFromStorage(resolveProfileMutedViewerSource(source));
        queryClient.setQueryData(createProfileMutedQueryKey(source, profileId, viewerProfile?.profileId), status);
        queryClient.setQueriesData<PagesData>({ queryKey: ['profiles', source, 'muted-list'] }, profilesPatcher);
    }
    queryClient.setQueriesData<PagesData>({ queryKey: ['suggested-follows', source], type: 'active' }, profilesPatcher);
    queryClient.invalidateQueries({ queryKey: ['suggested-follows-lite'] });
    queryClient.invalidateQueries({ queryKey: ['@internal', 'suggested-follows'] });
    if (action === 'mute' && !status) queryClient.setQueryData(['profile', 'mute-all', source, profileId], status);
}
