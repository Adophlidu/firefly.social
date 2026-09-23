import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { formatFireflyAccountProfileFromFireflyConnections } from '#/helpers/formatFireflyAccountProfileFromFireflyConnections.js';
import { hasFireflyAccount } from '#/helpers/hasFireflyAccount.js';
import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';
import { usePreferencesState } from '#/store/usePreferenceStore.js';

/** A Firefly profile id as the session holds it. */
export type FireflyAccountId = string | number;

export interface FireflyAccountCheck {
    hasFireflyAccount: boolean;
    displayName?: string;
    avatar?: string;
}

export function getCheckFireflyAccountQueryKey(accountId: FireflyAccountId | undefined) {
    return ['check-firefly-account', accountId] as const;
}

/**
 * Whether the Firefly account behind `accountId` has finished signup. A positive result is
 * remembered in FIREFLY_ACCOUNT_CHECKED_MAP so later checks skip the request.
 */
export async function checkFireflyAccount(accountId: FireflyAccountId | undefined): Promise<FireflyAccountCheck> {
    if (!accountId) return { hasFireflyAccount: false };

    const { preferences, setPreference } = usePreferencesState.getState();
    if (preferences.FIREFLY_ACCOUNT_CHECKED_MAP[accountId]) return { hasFireflyAccount: true };

    const connections = await getAllConnections();
    const created = hasFireflyAccount(connections.account);
    if (created) {
        setPreference('FIREFLY_ACCOUNT_CHECKED_MAP', (prev) => ({ ...prev, [accountId]: true }));
    }

    const profile = formatFireflyAccountProfileFromFireflyConnections(connections.account, false);
    return {
        hasFireflyAccount: created,
        displayName: profile?.displayName ?? undefined,
        avatar: profile?.avatar ?? undefined,
    };
}

/**
 * The same check through the query cache, so an imperative caller (the signup flow) and
 * `useCheckFireflyAccount` share one request and one cached answer.
 */
export function fetchFireflyAccountCheck(accountId: FireflyAccountId | undefined) {
    return queryClient.fetchQuery({
        queryKey: getCheckFireflyAccountQueryKey(accountId),
        queryFn: () => checkFireflyAccount(accountId),
        staleTime: STALE_TIMES.MINUTE_30,
    });
}

/** Record a profile the user just created, so no caller re-checks it. */
export function markFireflyAccountCreated(
    accountId: FireflyAccountId,
    profile: { displayName: string; avatar: string },
) {
    usePreferencesState.getState().setPreference('FIREFLY_ACCOUNT_CHECKED_MAP', (prev) => ({
        ...prev,
        [accountId]: true,
    }));
    queryClient.setQueryData<FireflyAccountCheck>(getCheckFireflyAccountQueryKey(accountId), {
        hasFireflyAccount: true,
        displayName: profile.displayName,
        avatar: profile.avatar,
    });
}
