import { AsyncStatus, Source } from '@dimensiondev/enums';
import type {
    IframeBridgeMethod,
    IframeBridgeRequestArguments,
    IframeBridgeResponseResult,
} from '@dimensiondev/iframe-bridge';
import { bom } from '@dimensiondev/utils/bom';
import { t } from '@lingui/core/macro';

import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { getProfileState } from '#/helpers/getProfileState.js';
import { twitterSocialMediaProxy } from '#/providers/twitter/SocialMedia.js';
import { useTwitterProfileStore } from '#/store/useProfileStore/useTwitterProfileStore.js';

/**
 * Resolves once the X store has rehydrated and finished checking its saved session. The store
 * bounds that check with its own auth deadlines, so no timer is needed here.
 */
function waitForTwitterStoreReady(): Promise<void> {
    const isReady = () =>
        useTwitterProfileStore.persist.hasHydrated() &&
        useTwitterProfileStore.getState().status !== AsyncStatus.Pending;
    if (isReady()) return Promise.resolve();

    return new Promise((resolve) => {
        const unsubscribe = useTwitterProfileStore.subscribe(() => {
            if (!isReady()) return;
            unsubscribe();
            resolve();
        });
    });
}

/**
 * Whether the host has a usable X session. While the store is still verifying the saved session
 * `currentProfile` is the stale persisted one (an expired session is only cleared afterwards), so
 * answer only once it has settled.
 */
export async function handleIsTwitterLoggedIn(): Promise<
    IframeBridgeResponseResult[IframeBridgeMethod.IS_TWITTER_LOGGED_IN]
> {
    const describeStore = () => {
        const state = useTwitterProfileStore.getState();
        return {
            hydrated: useTwitterProfileStore.persist.hasHydrated(),
            status: state.status,
            rawProfileId: state.currentProfile?.profileId ?? null,
            hasSession: Boolean(state.currentProfileSession),
        };
    };
    const startedAt = Date.now();
    console.info('[hotpot-probe] host received IS_TWITTER_LOGGED_IN', {
        origin: bom.location?.origin,
        ...describeStore(),
    });
    await waitForTwitterStoreReady();
    const loggedIn = Boolean(getProfileState(Source.Twitter).currentProfile);
    console.info('[hotpot-probe] host answering', { loggedIn, waitedMs: Date.now() - startedAt, ...describeStore() });
    return { loggedIn };
}

export async function handleRepostTwitter({
    tweetId,
}: IframeBridgeRequestArguments[IframeBridgeMethod.REPOST_TWITTER]): Promise<
    IframeBridgeResponseResult[IframeBridgeMethod.REPOST_TWITTER]
> {
    if (typeof tweetId !== 'string' || !/^[1-9]\d{0,19}$/.test(tweetId)) {
        throw new Error('Invalid Twitter post ID');
    }
    if (!getProfileState(Source.Twitter).currentProfile) {
        openLoginModalWithGuard({ source: Source.Twitter });
        return null;
    }

    // Same confirmation gate as FOLLOW_ACCOUNTS: campaign pages must not silently act on the X session.
    const confirmed = await openAndWaitForCloseConfirmModal({
        title: t`Repost on X`,
        variant: 'normal',
        content: t`This page asks to repost a post on X with your signed-in account.`,
        contentClass: 'text-main',
    });
    if (!confirmed) return null;

    await twitterSocialMediaProxy.mirrorPost(tweetId);
    return { reposted: true };
}
