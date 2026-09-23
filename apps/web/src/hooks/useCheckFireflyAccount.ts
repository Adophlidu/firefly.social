import { useQuery } from '@tanstack/react-query';

import { FetchError } from '#/constants/error.js';
import { STALE_TIMES } from '#/constants/query.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { checkFireflyAccount, getCheckFireflyAccountQueryKey } from '#/services/checkFireflyAccount.js';
import { usePreferencesState } from '#/store/usePreferenceStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export function useCheckFireflyAccount(withSyncing = true, forceQuery = false) {
    const isSyncing = useAsyncStatusAll();
    const { preferences, rehydrating } = usePreferencesState();
    const { currentProfileSession } = useFireflyProfileStore();

    const accountId = currentProfileSession?.profileId;
    const hasChecked = preferences.FIREFLY_ACCOUNT_CHECKED_MAP[accountId || ''] ?? false;

    const { data, isLoading } = useQuery({
        queryKey: getCheckFireflyAccountQueryKey(accountId),
        queryFn: () => checkFireflyAccount(accountId),
        staleTime: STALE_TIMES.MINUTE_30,

        retry: (failureCount, error) => {
            // do not retry on unauthorized errors
            if (error instanceof FetchError && error.status === 401) return false;
            return failureCount < 2;
        },
        enabled: !!accountId && (!hasChecked || forceQuery),
    });

    return {
        hasFireflyAccount: hasChecked && !forceQuery ? true : (data?.hasFireflyAccount ?? false),
        isLoading: hasChecked && !forceQuery ? false : isLoading || (withSyncing && isSyncing) || rehydrating,
        displayName: data?.displayName,
        avatar: data?.avatar,
    };
}
