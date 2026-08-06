import { FireflyPlatform } from '@dimensiondev/enums';
import { t } from '@lingui/core/macro';
import { useQueryClient } from '@tanstack/react-query';

import { isEventBookmarkAwareQueryKey } from '#/helpers/prediction/isEventBookmarkAwareQueryKey.js';
import {
    type EventBookmarkQueryData,
    removeEventFromBookmarkQueryData,
} from '#/helpers/prediction/removeEventFromBookmarkQueryData.js';
import { updateEventBookmarkStatusInQueryData } from '#/helpers/prediction/updateEventBookmarkStatusInQueryData.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useToggleBookmarkMutation } from '#/hooks/useToggleBookmarkMutation.js';
import { fireflyBookmarkProvider } from '#/providers/firefly/Bookmark.js';
import { capturePolymarketEventAddToFavoritesSuccess } from '#/providers/telemetry/capturePolymarketEvent.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

interface EventBookmarkItem {
    eventId: string;
    eventSlug: string;
    hasBookmarked?: boolean;
}

export function useToggleEventBookmark() {
    const isLogin = useIsLoginFirefly();
    const queryClient = useQueryClient();

    return useToggleBookmarkMutation<EventBookmarkItem>({
        isLoggedIn: isLogin === true,
        getHasBookmarked: (event) => Boolean(event.hasBookmarked),
        mutationFn: async (event) => {
            if (event.hasBookmarked) {
                await fireflyBookmarkProvider.unbookmarkEvent(event.eventId);
            } else {
                await fireflyBookmarkProvider.bookmarkEvent(event.eventId);
                const profileId = useFireflyProfileStore.getState().currentProfileSession?.profileId;
                if (profileId) capturePolymarketEventAddToFavoritesSuccess(event.eventSlug, `${profileId}`);
            }
        },
        onSuccess: (event) => {
            const hasBookmarked = !event.hasBookmarked;
            queryClient.setQueriesData(
                { queryKey: ['has-bookmarked', FireflyPlatform.BetsPMEvent, event.eventId] },
                { status: hasBookmarked, id: event.eventId },
            );
            queryClient.setQueriesData({ predicate: (query) => isEventBookmarkAwareQueryKey(query.queryKey) }, (data) =>
                updateEventBookmarkStatusInQueryData(data, event.eventId, hasBookmarked),
            );
            if (!hasBookmarked) {
                queryClient.setQueriesData<EventBookmarkQueryData>({ queryKey: ['bookmarks', 'events'] }, (data) =>
                    removeEventFromBookmarkQueryData(data, event.eventId),
                );
            }
            void queryClient.invalidateQueries({ queryKey: ['bookmarks', 'events'], refetchType: 'none' });
        },
        successMessages: {
            add: t`Market added to your favorites`,
            remove: t`Market removed from your favorites`,
        },
        errorMessages: {
            add: t`Failed to add to favorites`,
            remove: t`Failed to remove from favorites`,
        },
    });
}
