'use client';

import { AsyncStatus, Source } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { bom } from '@dimensiondev/utils/bom';

import type { CustomSelectors } from '#/helpers/createSelector.js';
import { createSelectors } from '#/helpers/createSelector.js';
import { isInternalLensHandle } from '#/helpers/isInternalLensHandle.js';
import { SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import { getLensProfileByHandle } from '#/providers/lens/getLensProfileByHandle.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { ensureProfileSessionInStore } from '#/services/ensureProfileSessionInStore.js';
import { createProfileState, customSelectors, type ProfileState } from '#/store/useProfileStore/createProfileState.js';

// One-time purge, per FW-8032: `lens-state` may still carry the auto-registered
// `ff-<uid>` account from before it got its own store (see
// docs/adr/0003-standalone-firefly-lens-account.md). Never re-added going
// forward, but existing local state needs cleaning up.
function purgeInternalLensAccount(state: ProfileState) {
    const hasInternalAccount = state.accounts.some((x) => isInternalLensHandle(x.profile.handle));
    if (hasInternalAccount) {
        state.updateAccounts(state.accounts.filter((x) => !isInternalLensHandle(x.profile.handle)));
    }
    if (state.currentProfile && isInternalLensHandle(state.currentProfile.handle)) {
        state.resetCurrentAccount();
    }
}

// Permanent defensive filter (belt-and-braces alongside the purge above) so the
// internal account can never surface via `.use.accounts()` / `.use.currentProfile()`,
// the accessors every Lens UI surface (Compose, Timeline, Settings, My Account,
// Notification) reads through.
const lensCustomSelectors: CustomSelectors<ProfileState> = {
    ...customSelectors,
    accounts: (state) => state.accounts.filter((x) => !isInternalLensHandle(x.profile.handle)),
    currentProfile: (state) => {
        const profile = customSelectors.currentProfile!(state);
        return profile && !isInternalLensHandle(profile.handle) ? profile : null;
    },
};

const state = createProfileState(
    {
        refreshProfile: (profile: Profile) => getLensProfileByHandle(profile.handle),
        refreshSession: () => lensSessionHolder.refreshSession(),
    },
    {
        name: 'lens-state',
        onRehydrateStorage: () => async (state) => {
            if (!bom.window || !state) return;

            state.upgrade();
            purgeInternalLensAccount(state);
            let expectedTransition = lensSessionHolder.transitionGeneration;
            const isTransitionCurrent = () => lensSessionHolder.transitionGeneration === expectedTransition;

            try {
                state.__setStatus__(AsyncStatus.Pending);
                // Lens has been flaky/slow lately; cap the session bootstrap at 3s so a
                // stuck Lens API doesn't hold the whole app on the loading screen (see
                // useAsyncStatusAll, which every page's login gate reads from).
                await ensureProfileSessionInStore(Source.Lens, state, isTransitionCurrent, 3 * 1000);
                if (!isTransitionCurrent()) return;

                const currentSession = state.currentProfileSession as LensSession | null;
                if (currentSession) {
                    expectedTransition += 1;
                    // The Lens SDK's resumeSession() has no signal/cancellation support, so it
                    // can't be capped the way the check above is. Racing it against a timeout
                    // was tried and reverted: AsyncStatus.Idle would flip before
                    // lensSessionClientHolder's session client is actually set, so any Lens
                    // action (follow/like/comment/...) triggered in that window throws
                    // AuthenticationError instead of just being slow to become available.
                    await lensSessionHolder.resumeSession(currentSession);
                }
            } catch (error) {
                if (error instanceof SessionTransitionSupersededError) return;
                lensSessionHolder.removeSession();
                expectedTransition = lensSessionHolder.transitionGeneration;
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'useLensProfileStore',
                    op: 'rehydrateSession',
                });
            } finally {
                if (isTransitionCurrent()) state.__setStatus__(AsyncStatus.Idle);
            }
        },
    },
);

export const useLensProfileStore = createSelectors(state, lensCustomSelectors);
