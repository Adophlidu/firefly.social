import { queryClient } from '#/configs/queryClient.js';
import { formatFireflyAccountProfileFromFireflyConnections } from '#/helpers/formatFireflyAccountProfileFromFireflyConnections.js';
import { hasFireflyAccount } from '#/helpers/hasFireflyAccount.js';
import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';
import type { FireflyConnection } from '#/providers/types/Firefly.js';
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

    const { preferences } = usePreferencesState.getState();
    if (preferences.FIREFLY_ACCOUNT_CHECKED_MAP[accountId]) return { hasFireflyAccount: true };

    const connections = await getAllConnections();
    const check = toFireflyAccountCheck(connections.account);
    if (check.hasFireflyAccount) rememberFireflyAccount(accountId);
    return check;
}

function toFireflyAccountCheck(connections: FireflyConnection[]): FireflyAccountCheck {
    const profile = formatFireflyAccountProfileFromFireflyConnections(connections, false);
    return {
        hasFireflyAccount: hasFireflyAccount(connections),
        displayName: profile?.displayName ?? undefined,
        avatar: profile?.avatar ?? undefined,
    };
}

function rememberFireflyAccount(accountId: FireflyAccountId) {
    usePreferencesState.getState().setPreference('FIREFLY_ACCOUNT_CHECKED_MAP', (prev) => ({
        ...prev,
        [accountId]: true,
    }));
}

/**
 * The same check for connections a caller already fetched (the signup flow reads the whole
 * account to pick its next step): remembered and cached exactly like a query result, so
 * `useCheckFireflyAccount` and `openLoginModalWithGuard` agree with the flow.
 */
export function recordFireflyAccountCheck(accountId: FireflyAccountId, connections: FireflyConnection[]) {
    const check = toFireflyAccountCheck(connections);
    if (check.hasFireflyAccount) rememberFireflyAccount(accountId);
    queryClient.setQueryData<FireflyAccountCheck>(getCheckFireflyAccountQueryKey(accountId), check);
    return check;
}

/** Record a profile the user just created, so no caller re-checks it. */
export function markFireflyAccountCreated(
    accountId: FireflyAccountId,
    profile: { displayName: string; avatar: string },
) {
    rememberFireflyAccount(accountId);
    queryClient.setQueryData<FireflyAccountCheck>(getCheckFireflyAccountQueryKey(accountId), {
        hasFireflyAccount: true,
        displayName: profile.displayName,
        avatar: profile.avatar,
    });
}
