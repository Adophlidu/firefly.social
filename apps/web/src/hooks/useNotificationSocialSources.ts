import { SORTED_SOCIAL_SOURCES, X_WEBHOOK_WHITELIST_CLIENT_IDS } from '@dimensiondev/constants/computed';
import { Source } from '@dimensiondev/enums';
import { useMemo } from 'react';

import { useTwitterProfileStore } from '#/store/useProfileStore/useTwitterProfileStore.js';

/**
 * Social protocols merged into the behavior-based notification lists. X is only
 * included for whitelisted profiles (its notifications arrive via webhook);
 * there is no dedicated X tab anymore.
 */
export function useNotificationSocialSources() {
    const currentTwitterProfile = useTwitterProfileStore.use.currentProfile();
    const profileId = currentTwitterProfile?.profileId;

    return useMemo(
        () =>
            !!profileId && X_WEBHOOK_WHITELIST_CLIENT_IDS.includes(profileId)
                ? SORTED_SOCIAL_SOURCES
                : SORTED_SOCIAL_SOURCES.filter((source) => source !== Source.Twitter),
        [profileId],
    );
}
