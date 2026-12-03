'use client';

import { useRouter } from '@bprogress/next';
import { PageRoute, SignupStep } from '@dimensiondev/enums';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import { delay } from '@dimensiondev/utils/delay';
import { Trans } from '@lingui/react/macro';
import { isCancelledError } from '@tanstack/react-query';
import { first } from 'lodash-es';
import { useSearchParams } from 'next/navigation.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { playSignupAudio, preloadSignupAudio } from '#/app/[locale]/(whiteboard)/signup/pages/audio.js';
import { queryClient } from '#/configs/queryClient.js';
import { seedActivationGuide } from '#/helpers/activationGuide.js';
import { enqueueErrorMessage, enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { getAllAccounts } from '#/helpers/getAllProfiles.js';
import { getSignupRedirectPath } from '#/helpers/getSignupRedirectPath.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';
import {
    hasEmailConnection,
    resolveNextSignupStep,
    resolveSignupLanding,
    type SignupLanding,
} from '#/helpers/resolveNextSignupStep.js';
import { SIGNUP_MORE_SOCIAL_PARAM, SIGNUP_STEP_PARAM } from '#/helpers/signupNextPath.js';
import { getSignupSeenChecks, markSignupCheckSeen } from '#/helpers/signupSeenChecks.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { logger } from '#/libs/Logger.js';
import type { FireflySession } from '#/providers/firefly/Session.js';
import { waitForLensManagerPrompt } from '#/providers/lens/setPrivyAsLensManager.js';
import { captureSignupFlowCompleteEvent } from '#/providers/telemetry/captureSignupFlowEvent.js';
import { resumeFireflySession } from '#/services/account.js';
import {
    type FireflyAccountId,
    markFireflyAccountCreated,
    recordFireflyAccountCheck,
} from '#/services/checkFireflyAccount.js';
import { waitForMetricsSynced } from '#/services/waitForMetricsSynced.js';
import { usePreferencesState } from '#/store/usePreferenceStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useThirdPartyProfileStore } from '#/store/useProfileStore/useThirdPartyProfileStore.js';
import { useSignupFlowStore } from '#/store/useSignupFlowStore.js';

export interface CreatedProfile {
    nickname: string;
    avatar: string;
}

/** What the Success step celebrates: a new identity, or a returning user who completed a check. */
export interface SignupOutcome {
    kind: Exclude<SignupLanding, 'redirect'>;
    profile: CreatedProfile;
}

/** steps that only make sense with a Firefly session: the post-login checks and the profile form */
const SIGNED_IN_STEPS = new Set<SignupStep>([
    SignupStep.AddEmail,
    SignupStep.ConnectAccounts,
    SignupStep.CreateAccountForm,
]);
/** steps where a Firefly session appearing means "the visitor just signed in" */
const ENTRY_STEPS = new Set<SignupStep>([SignupStep.Welcome, SignupStep.LoginSocialPlatform]);
/** the skippable checks; being shown once is what counts, whether completed or skipped */
const OPTIONAL_STEPS = new Set<SignupStep>([SignupStep.AddEmail, SignupStep.ConnectAccounts]);

function parseStep(value: string | null): SignupStep {
    return value && (Object.values(SignupStep) as string[]).includes(value)
        ? (value as SignupStep)
        : SignupStep.Welcome;
}

function writeStep(step: SignupStep, mode: 'replace' | 'push' = 'replace') {
    const url = new URL(location.href);
    url.searchParams.set(SIGNUP_STEP_PARAM, step);
    // the open "More social options" list belongs to the sign-in step only
    if (step !== SignupStep.LoginSocialPlatform) url.searchParams.delete(SIGNUP_MORE_SOCIAL_PARAM);
    // The native History API is what Next.js syncs useSearchParams with; unlike router.replace
    // it does not fetch the page again for a step change. Steps replace each other so the wizard
    // stays out of the browser history, except welcome -> sign-in (see goTo).
    if (mode === 'push') history.pushState(null, '', url);
    else history.replaceState(null, '', url);
}

/**
 * Whether the sign-in step was pushed on top of the welcome step in this page load, so the
 * in-page back arrow can pop it instead of stacking a second welcome entry (#11829 SU11).
 */
let signInPushedFromWelcome = false;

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

async function fetchConnections() {
    const data = await queryClient.fetchQuery({ ...queryMyAllConnections, staleTime: 0, retry: 2 });
    return data.__origin__;
}

/**
 * `isNew` stays on the session for its lifetime, so an account that already went through the
 * profile form (recorded in the checked map) is a returning one whatever the payload says.
 */
function isNewAccount(session: FireflySession, accountId: string) {
    if (!session.payload?.isNew) return false;
    return !usePreferencesState.getState().preferences.FIREFLY_ACCOUNT_CHECKED_MAP[accountId];
}

/**
 * Owns the /signup wizard: the step (read from `?step=`, guarded so a step the visitor is not
 * ready for falls back), the post-login checks of FW-8177 (email, social accounts, profile, in
 * `resolveNextSignupStep`), and the one place that decides where a signed-in visitor goes,
 * whether the session was there on page load, came back from an OAuth redirect, or came out
 * of a login modal.
 */
export function useSignupFlow() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { currentProfileSession } = useFireflyProfileStore();
    const fireflyAccountId = currentProfileSession?.profileId;
    const hasFireflySession = !!fireflyAccountId;

    const [outcome, setOutcome] = useState<SignupOutcome | null>(null);
    const [resolving, setResolving] = useState(false);
    const [resolveError, setResolveError] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const leavingRef = useRef(false);
    const loginInFlight = useRef(false);
    const resolveTask = useRef<Promise<void> | null>(null);

    const requestedStep = parseStep(searchParams.get(SIGNUP_STEP_PARAM));
    const step =
        SIGNED_IN_STEPS.has(requestedStep) && !hasFireflySession
            ? SignupStep.LoginSocialPlatform
            : requestedStep === SignupStep.Success && !outcome
              ? hasFireflySession
                  ? SignupStep.LoginSocialPlatform
                  : SignupStep.Welcome
              : requestedStep;

    // Keep the URL honest when a guard rewrote the requested step, or the URL named no valid step
    // (`?step=bogus` shows the welcome step, so the URL says so; #11829 SU11).
    const rawStep = searchParams.get(SIGNUP_STEP_PARAM);
    useEffect(() => {
        if (step !== requestedStep || (rawStep !== null && rawStep !== step)) writeStep(step);
    }, [step, requestedStep, rawStep]);

    // A browser back (or swipe) from sign-in lands on welcome, which pops our pushed entry.
    useEffect(() => {
        const onPopState = () => {
            signInPushedFromWelcome = false;
        };
        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, []);

    const goTo = useCallback((next: SignupStep) => {
        // Welcome -> sign-in is the one step change that enters the browser history, so the phone's
        // back gesture returns to welcome instead of leaving the flow (#11829 SU11).
        const currentStep = parseStep(new URL(location.href).searchParams.get(SIGNUP_STEP_PARAM));
        if (currentStep === SignupStep.Welcome && next === SignupStep.LoginSocialPlatform) {
            writeStep(next, 'push');
            signInPushedFromWelcome = true;
            return;
        }
        if (next === SignupStep.Welcome && signInPushedFromWelcome) {
            // the in-page arrow does what the browser back does: pop the pushed entry
            signInPushedFromWelcome = false;
            history.back();
            return;
        }
        writeStep(next);
        // warm up the success-step music while the user fills the form,
        // so preload="none" doesn't delay playback on slow connections
        if (next === SignupStep.CreateAccountForm) preloadSignupAudio();
    }, []);

    // A check counts as shown the moment it opens; the profile form only once it is submitted,
    // so a reload in the middle of it comes back to the form instead of skipping it.
    const enter = useCallback(
        (next: SignupStep) => {
            if (OPTIONAL_STEPS.has(next)) {
                const flow = useSignupFlowStore.getState();
                flow.markShown(next);
                if (flow.accountId) markSignupCheckSeen(flow.accountId, next);
            }
            goTo(next);
        },
        [goTo],
    );

    const leave = useCallback(() => {
        if (leavingRef.current) return;
        leavingRef.current = true;
        setLeaving(true);
        useSignupFlowStore.getState().reset();
        router.replace(getSignupRedirectPath());
    }, [router]);

    /** One completion event per flow run (#11616): the landing, the steps shown and how long they took. */
    const reportComplete = useCallback((outcome: SignupLanding) => {
        const flow = useSignupFlowStore.getState();
        if (flow.completed) return;
        flow.markCompleted();
        captureSignupFlowCompleteEvent(outcome, flow);
        // Accounts this browser just created get the first-session activation guide (#11610);
        // returning accounts are never seeded, so they never see the card.
        if (flow.isNew && flow.accountId) seedActivationGuide(flow.accountId);
    }, []);

    // The post-login checks: wait for the metrics sync, read the account's connections and move
    // to the first check it still needs, or settle the landing. Concurrent callers share one run.
    const resolve = useCallback(() => {
        if (!resolveTask.current) {
            resolveTask.current = (async () => {
                setResolving(true);
                setResolveError(false);
                try {
                    // a Lens login may still be asking the user to bind the manager
                    await waitForLensManagerPrompt();
                    await waitForMetricsSynced();
                    const session = useFireflyProfileStore.getState().currentProfileSession as FireflySession | null;
                    const accountId = session?.profileId;
                    // signed out while waiting: there is nothing to check
                    if (!session || !accountId) return;

                    const flow = useSignupFlowStore.getState();
                    flow.start(accountId, isNewAccount(session, accountId));
                    const connections = await fetchConnections();
                    const check = recordFireflyAccountCheck(accountId, connections.account);
                    const next = resolveNextSignupStep(connections, {
                        ...useSignupFlowStore.getState(),
                        seen: getSignupSeenChecks(accountId),
                    });
                    if (next !== SignupStep.Success) {
                        enter(next);
                        return;
                    }

                    const landing = resolveSignupLanding(useSignupFlowStore.getState());
                    if (landing === 'redirect') {
                        reportComplete('redirect');
                        leave();
                        return;
                    }
                    reportComplete(landing);
                    setOutcome({
                        kind: landing,
                        profile: { nickname: check.displayName ?? '', avatar: check.avatar ?? '' },
                    });
                } catch (error) {
                    // A session change (a failed login rolling back, an account switch or removal)
                    // cancelled the connections query. Not a failure: with no Firefly session left
                    // there is nothing to check; with one left, the Retry button runs the checks
                    // again (the effect below also does when the account changed).
                    if (isCancelledError(error)) {
                        if (useFireflyProfileStore.getState().currentProfileSession) setResolveError(true);
                        return;
                    }
                    setResolveError(true);
                    enqueueMessageFromError(error, <Trans>Failed to load your account. Please try again.</Trans>);
                } finally {
                    resolveTask.current = null;
                    setResolving(false);
                }
            })();
        }
        return resolveTask.current;
    }, [enter, leave, reportComplete]);

    // Social sessions can exist without a Firefly session (a login modal that stopped short):
    // resume one from the first of them so the checks have an account to read.
    const ensureFireflySession = useCallback(async () => {
        if (useFireflyProfileStore.getState().currentProfileSession) return true;
        const account = first(getAllAccounts());
        if (!account) return false;
        try {
            await resumeFireflySession(account);
            return true;
        } catch {
            enqueueErrorMessage(<Trans>Failed to resume Firefly session. Please try again.</Trans>);
            return false;
        }
    }, []);

    /**
     * Run a login modal to completion. `openModal` resolves when the modal closes; only a close
     * that added a session continues into the checks, a dismissed modal changes nothing. A
     * login that leaves the page (Google, Apple, Telegram) never resolves: the page reload
     * brings the session back through the effect below.
     */
    const resolvedFor = useRef<FireflyAccountId | null>(null);
    const signInWith = useCallback(
        async (openModal: () => Promise<unknown>) => {
            if (leavingRef.current || loginInFlight.current) return;
            loginInFlight.current = true;
            const before = snapshotAccounts();
            try {
                await openModal();
                if (!hasNewLogin(before, snapshotAccounts())) return;
                if (!(await ensureFireflySession())) return;
                // claimed before the modal guard lifts, so the effect below does not run the checks a second time
                resolvedFor.current = useFireflyProfileStore.getState().currentProfileSession?.profileId ?? null;
            } catch (error) {
                logger.warn('[signup] login modal aborted', error);
                return;
            } finally {
                loginInFlight.current = false;
            }
            await resolve();
        },
        [ensureFireflySession, resolve],
    );

    // A session present on an entry step (page load, an OAuth redirect coming back, an inline QR
    // login) is the "just signed in" signal: run the checks once per account. A modal in flight
    // owns its own session and hands over through signInWith.
    useEffect(() => {
        if (!fireflyAccountId) return;
        router.prefetch(PageRoute.FollowingPosts);
        if (!ENTRY_STEPS.has(step)) return;
        if (loginInFlight.current || resolvedFor.current === fireflyAccountId) return;
        resolvedFor.current = fireflyAccountId;
        void resolve();
    }, [fireflyAccountId, step, router, resolve]);

    /** Leave the current check, done or skipped, and move to whatever the account still needs. */
    const advance = useCallback(async () => {
        useSignupFlowStore.getState().markShown(step);
        await resolve();
    }, [step, resolve]);

    const completeProfile = useCallback(
        (profile: CreatedProfile) => {
            const accountId = useFireflyProfileStore.getState().currentProfileSession?.profileId;
            if (accountId)
                markFireflyAccountCreated(accountId, { displayName: profile.nickname, avatar: profile.avatar });
            const flow = useSignupFlowStore.getState();
            flow.markShown(SignupStep.CreateAccountForm);
            // a submitted form is a completed check, so a returning user is welcomed back
            const kind =
                resolveSignupLanding(useSignupFlowStore.getState()) === 'welcome_back'
                    ? 'welcome_back'
                    : 'identity_active';
            reportComplete(kind);
            setOutcome({ kind, profile });
        },
        [reportComplete],
    );

    // The success step needs its outcome committed before its guard sees the URL change.
    useEffect(() => {
        if (!outcome) return;
        goTo(SignupStep.Success);
        delay(500).then(() => playSignupAudio());
    }, [outcome, goTo]);

    // The check step shown right before the current one, if any. The email check has nothing
    // to go back to once an email is bound. sessionStorage is client-only: the server renders
    // no Back button.
    const shown = useSignupFlowStore.use.shown();
    const mounted = useMounted();
    const { data: connections } = useAllConnections();
    const previousStep = useMemo(() => {
        if (!mounted) return null;
        const index = shown.indexOf(step);
        const before = index === -1 ? shown : shown.slice(0, index);
        const emailBound = !!connections && hasEmailConnection(connections.__origin__);
        return before.filter((x) => !(emailBound && x === SignupStep.AddEmail)).at(-1) ?? null;
    }, [mounted, shown, step, connections]);

    const goBack = useCallback(() => {
        if (!previousStep) return;
        useSignupFlowStore.getState().backTo(previousStep);
        enter(previousStep);
    }, [previousStep, enter]);

    return {
        step,
        hasFireflySession,
        outcome,
        /** the page is deciding where a signed-in visitor goes, or already navigating away */
        busy: resolving || leaving,
        leaving,
        /** the last run of the checks failed; `retry` runs it again */
        resolveError,
        retry: resolve,
        /** null when there is no earlier check step to go back to */
        previousStep,
        goTo,
        goBack,
        advance,
        signInWith,
        completeProfile,
        leave,
    };
}

export type SignupFlow = ReturnType<typeof useSignupFlow>;
export type SignInWith = SignupFlow['signInWith'];
