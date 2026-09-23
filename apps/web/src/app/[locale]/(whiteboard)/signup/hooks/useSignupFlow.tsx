'use client';

import { useRouter } from '@bprogress/next';
import { PageRoute, SignupStep } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { delay } from '@dimensiondev/utils/delay';
import { Trans } from '@lingui/react/macro';
import { first } from 'lodash-es';
import { useSearchParams } from 'next/navigation.js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { playSignupAudio, preloadSignupAudio } from '#/app/[locale]/(whiteboard)/signup/pages/audio.js';
import { enqueueErrorMessage, enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { getAllAccounts } from '#/helpers/getAllProfiles.js';
import { getSignupRedirectPath } from '#/helpers/getSignupRedirectPath.js';
import { logger } from '#/libs/Logger.js';
import { resumeFireflySession } from '#/services/account.js';
import {
    fetchFireflyAccountCheck,
    type FireflyAccountId,
    markFireflyAccountCreated,
} from '#/services/checkFireflyAccount.js';
import { waitForMetricsSynced } from '#/services/waitForMetricsSynced.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useThirdPartyProfileStore } from '#/store/useProfileStore/useThirdPartyProfileStore.js';

const STEP_PARAM = 'step';

export interface CreatedProfile {
    nickname: string;
    avatar: string;
}

function parseStep(value: string | null): SignupStep {
    return value && (Object.values(SignupStep) as string[]).includes(value)
        ? (value as SignupStep)
        : SignupStep.Welcome;
}

function writeStep(step: SignupStep) {
    const url = new URL(location.href);
    url.searchParams.set(STEP_PARAM, step);
    // The native History API is what Next.js syncs useSearchParams with; unlike router.replace
    // it does not fetch the page again for a step change, and replace keeps the wizard out of
    // the browser history: the in-page arrows are the way back.
    history.replaceState(null, '', url);
}

function snapshotAccounts() {
    return {
        fireflyAccountId: useFireflyProfileStore.getState().currentProfileSession?.profileId ?? null,
        count: getAllAccounts().length + useThirdPartyProfileStore.getState().accounts.length,
    };
}

type AccountsSnapshot = ReturnType<typeof snapshotAccounts>;

function hasNewLogin(before: AccountsSnapshot, after: AccountsSnapshot) {
    return after.fireflyAccountId !== before.fireflyAccountId || after.count > before.count;
}

/**
 * Owns the /signup wizard: the step (read from `?step=`, guarded so a step the visitor is not
 * ready for falls back), the profile created on the form, and the one place that decides where
 * a signed-in visitor goes, whether the session was there on page load, came out of a login
 * modal, or was resumed by the Next button.
 */
export function useSignupFlow() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { currentProfileSession } = useFireflyProfileStore();
    const fireflyAccountId = currentProfileSession?.profileId;
    const hasFireflySession = !!fireflyAccountId;

    const [createdProfile, setCreatedProfile] = useState<CreatedProfile | null>(null);
    const [settling, setSettling] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const leavingRef = useRef(false);
    const loginInFlight = useRef(false);
    const settleTask = useRef<Promise<boolean> | null>(null);

    const requestedStep = parseStep(searchParams.get(STEP_PARAM));
    const step =
        requestedStep === SignupStep.CreateAccountForm && !hasFireflySession
            ? SignupStep.LoginSocialPlatform
            : requestedStep === SignupStep.Success && !createdProfile
              ? hasFireflySession
                  ? SignupStep.LoginSocialPlatform
                  : SignupStep.Welcome
              : requestedStep;

    // Keep the URL honest when a guard rewrote the requested step.
    useEffect(() => {
        if (step !== requestedStep) writeStep(step);
    }, [step, requestedStep]);

    const goTo = useCallback((next: SignupStep) => {
        writeStep(next);
        // warm up the success-step music while the user fills the form,
        // so preload="none" doesn't delay playback on slow connections
        if (next === SignupStep.CreateAccountForm) preloadSignupAudio();
    }, []);

    const leave = useCallback(() => {
        if (leavingRef.current) return;
        leavingRef.current = true;
        setLeaving(true);
        router.replace(getSignupRedirectPath());
    }, [router]);

    // Wait for the post-login metrics sync, then answer whether the Firefly account behind the
    // current session has finished signup. Concurrent callers share one run.
    const settle = useCallback(() => {
        if (!settleTask.current) {
            settleTask.current = (async () => {
                setSettling(true);
                try {
                    await waitForMetricsSynced();
                    const accountId = useFireflyProfileStore.getState().currentProfileSession?.profileId;
                    const check = await fetchFireflyAccountCheck(accountId);
                    return check.hasFireflyAccount;
                } finally {
                    settleTask.current = null;
                    setSettling(false);
                }
            })();
        }
        return settleTask.current;
    }, []);

    // A login just produced a session: an existing account goes to the feed, a new one to the form.
    const finishLogin = useCallback(async () => {
        try {
            if (await settle()) leave();
            else goTo(SignupStep.CreateAccountForm);
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to resume Firefly session. Please try again.</Trans>);
        }
    }, [settle, leave, goTo]);

    /**
     * Run a login modal to completion. `openModal` resolves when the modal closes; only a close
     * that added a session continues into the flow, a dismissed modal changes nothing.
     */
    const signInWith = useCallback(
        async (openModal: () => Promise<unknown>) => {
            if (leavingRef.current || loginInFlight.current) return;
            loginInFlight.current = true;
            const before = snapshotAccounts();
            try {
                await openModal();
            } catch (error) {
                logger.warn('[signup] login modal aborted', error);
                return;
            } finally {
                loginInFlight.current = false;
            }
            if (!hasNewLogin(before, snapshotAccounts())) return;
            await finishLogin();
        },
        [finishLogin],
    );

    const [{ loading: advancing }, next] = useAsyncFn(async () => {
        if (leavingRef.current) return;
        if (!useFireflyProfileStore.getState().currentProfileSession) {
            // social accounts without a Firefly session: resume one from the first of them
            const account = first(getAllAccounts());
            if (!account) {
                enqueueErrorMessage(<Trans>Bad login state, please try to login again.</Trans>);
                return;
            }
            loginInFlight.current = true;
            try {
                await resumeFireflySession(account);
            } catch {
                enqueueErrorMessage(<Trans>Failed to resume Firefly session. Please try again.</Trans>);
                return;
            } finally {
                loginInFlight.current = false;
            }
        }
        await finishLogin();
    }, [finishLogin]);

    const completeProfile = useCallback((profile: CreatedProfile) => {
        const accountId = useFireflyProfileStore.getState().currentProfileSession?.profileId;
        if (accountId) markFireflyAccountCreated(accountId, { displayName: profile.nickname, avatar: profile.avatar });
        setCreatedProfile(profile);
    }, []);

    // The success step needs the created profile committed before its guard sees the URL change.
    useEffect(() => {
        if (!createdProfile) return;
        goTo(SignupStep.Success);
        delay(500).then(() => playSignupAudio());
    }, [createdProfile, goTo]);

    // A session that is already here (page load, or a login that reloaded the page) leaves
    // when its account exists and otherwise stays put; only a login event enters the form.
    // A modal in flight owns its own session, so it is left to signInWith / next.
    const settledFor = useRef<FireflyAccountId | null>(null);
    useEffect(() => {
        if (!fireflyAccountId) return;
        router.prefetch(PageRoute.FollowingPosts);
        if (loginInFlight.current || settledFor.current === fireflyAccountId) return;
        settledFor.current = fireflyAccountId;
        settle()
            .then((created) => {
                if (created) leave();
            })
            .catch((error) => {
                logger.warn('[signup] account check failed', error);
            });
    }, [fireflyAccountId, router, settle, leave]);

    return {
        step,
        goTo,
        hasFireflySession,
        createdProfile,
        /** the page is deciding where a signed-in visitor goes, or already navigating away */
        busy: settling || advancing || leaving,
        leaving,
        signInWith,
        next,
        completeProfile,
        leave,
    };
}

export type SignupFlow = ReturnType<typeof useSignupFlow>;
