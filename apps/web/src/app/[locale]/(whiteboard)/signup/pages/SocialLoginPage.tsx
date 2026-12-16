'use client';

import { SignupStep, Source } from '@dimensiondev/enums';
import { BackButton } from '@dimensiondev/ui/BackButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { AnimatePresence, motion } from 'framer-motion';
import { useSearchParams } from 'next/navigation.js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Card, CardOverlay } from '#/app/[locale]/(whiteboard)/components/Signup/Card.js';
import { LoginButton } from '#/app/[locale]/(whiteboard)/components/Signup/LoginButton.js';
import { ShadowInAndOut } from '#/app/[locale]/(whiteboard)/components/Signup/ShadowInAndOut.js';
import { SquareButton } from '#/app/[locale]/(whiteboard)/components/Signup/SquareButton.js';
import { QrLoginTabs } from '#/app/[locale]/(whiteboard)/signup/components/QrLoginTabs.js';
import { SignupEmailStep } from '#/app/[locale]/(whiteboard)/signup/components/SignupEmailStep.js';
import type { SignInWith } from '#/app/[locale]/(whiteboard)/signup/hooks/useSignupFlow.js';
import { activateWalletStack } from '#/controllers/activateWalletStack.js';
import { SIGNUP_MORE_SOCIAL_PARAM } from '#/helpers/signupNextPath.js';
import { autoLoginLensAccountsInSignup } from '#/providers/lens/autoLoginLensAccountsInSignup.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/** the collapsed "More social options" list, in Figma order */
const MORE_SOCIAL_SOURCES = [Source.Lens, Source.Farcaster, Source.Bsky, Source.Telegram, Source.Apple] as const;

interface SocialLoginPageProps {
    /** the flow is running the post-login checks, or already navigating away */
    busy: boolean;
    /** the post-login checks failed; `onRetry` runs them again */
    error: boolean;
    onRetry: () => void;
    onBack: () => void;
    onSignIn: SignInWith;
}

/**
 * Step 1 (FW-8177): the Firefly App / Orb App QR code, Google, X and Email first, the remaining
 * social options folded. No Next button: a session appearing on any channel moves the flow on.
 */
export function SocialLoginPage({ busy, error, onRetry, onBack, onSignIn }: SocialLoginPageProps) {
    // Reaching the login step is the first point a wallet flow (Lens / wallet
    // connect) can be triggered on /signup. Mount the deferred wallet stack now,
    // before any login modal opens, so the wagmi/AppKit context is ready without
    // racing the modal open. Off first paint (the Welcome step), the stack — and
    // its ~wallet chunks — stay unloaded.
    useEffect(() => {
        void activateWalletStack();
    }, []);

    // The open list lives in the URL (`?more=1`) so it survives the full-page round trip of
    // the X, Google, Apple and Telegram logins: next-auth and `rememberSignupReturnStep` both
    // bring the current query back.
    const searchParams = useSearchParams();
    const [initialExpanded] = useState(() => searchParams.get(SIGNUP_MORE_SOCIAL_PARAM) === '1');
    const [expanded, setExpanded] = useState(initialExpanded);
    const moreRef = useRef<HTMLDivElement>(null);
    const toggleExpanded = useCallback(() => {
        const url = new URL(location.href);
        if (expanded) url.searchParams.delete(SIGNUP_MORE_SOCIAL_PARAM);
        else url.searchParams.set(SIGNUP_MORE_SOCIAL_PARAM, '1');
        // same as the step: replaceState keeps the toggle out of the history and skips a refetch
        history.replaceState(null, '', url);
        setExpanded(!expanded);
    }, [expanded]);

    // Back from a redirect with the list already open: no expand animation runs, so bring
    // the list into view right away. Later toggles scroll from onAnimationComplete.
    useEffect(() => {
        if (initialExpanded) moreRef.current?.scrollIntoView({ block: 'end' });
    }, [initialExpanded]);

    // Email opens its form inside the card. The flow treats it like a login modal: the
    // promise handed to onSignIn settles when the form connects or the user goes back.
    const [emailOpen, setEmailOpen] = useState(false);
    const finishEmail = useRef<(() => void) | null>(null);
    const closeEmail = useCallback(() => {
        setEmailOpen(false);
        finishEmail.current?.();
        finishEmail.current = null;
    }, []);
    const openEmail = useCallback(() => {
        void onSignIn(
            () =>
                new Promise<void>((resolve) => {
                    finishEmail.current = resolve;
                    setEmailOpen(true);
                }),
        );
    }, [onSignIn]);
    useEffect(() => () => finishEmail.current?.(), []);

    // a new view moves focus to its heading, so screen readers announce it; the email form
    // focuses its own field instead
    const headingRef = useRef<HTMLHeadingElement>(null);
    useEffect(() => {
        if (!emailOpen) headingRef.current?.focus({ preventScroll: true });
    }, [emailOpen]);

    useEffect(() => {
        return useFireflyProfileStore.subscribe((state, prevState) => {
            const currentId = state.currentProfileSession?.profileId;
            const prevId = prevState.currentProfileSession?.profileId;
            if (!currentId || currentId === prevId) return;

            autoLoginLensAccountsInSignup({ fireflyAccountId: currentId.toString() });
        });
    }, []);

    return (
        <ShadowInAndOut className="absolute inset-0 z-1 flex items-center justify-center overflow-hidden">
            <Card>
                {busy ? (
                    // the post-login checks take well under a second: a quiet spinner, not the
                    // profile form's "Generating" progress bar
                    <CardOverlay className="flex flex-col items-center justify-center gap-3 bg-white/80">
                        <LoadingIcon size="xl" className="text-[#171717]" />
                        <span className="text-sm font-medium text-[#171717]">
                            <Trans>Signing in...</Trans>
                        </span>
                    </CardOverlay>
                ) : error ? (
                    <CardOverlay className="flex flex-col items-center justify-center gap-6 bg-white/90 p-6 text-center">
                        <span className="text-sm font-medium text-[#171717]">
                            <Trans>Failed to load your account. Please try again.</Trans>
                        </span>
                        <SquareButton colorMode="dark" onClick={onRetry}>
                            <span className="text-base font-medium text-white">
                                <Trans>Retry</Trans>
                            </span>
                        </SquareButton>
                    </CardOverlay>
                ) : null}
                <div className="flex h-full flex-col px-3 pb-2 pt-3 md:px-12 md:pb-6 md:pt-8">
                    <div className="flex h-6 shrink-0 items-center bg-white">
                        <BackButton
                            className="-m-1.5 hover:bg-black/5 active:bg-black/5"
                            IconProps={{ className: 'text-[#171717]' }}
                            onClick={emailOpen ? closeEmail : onBack}
                        />
                    </div>
                    {/* Figma: the title stays put; only the QR code and the options below it scroll */}
                    <div className="mt-2 shrink-0 text-center">
                        <h1
                            ref={headingRef}
                            tabIndex={-1}
                            className="text-2xl font-semibold text-[#171717] outline-none"
                        >
                            {emailOpen ? <Trans>Continue with Email</Trans> : <Trans>Pick a way to sign in</Trans>}
                        </h1>
                    </div>
                    {emailOpen ? <SignupEmailStep onConnected={closeEmail} /> : null}
                    {/* The fades say there is more above or below (the scrollbar is hidden); pt-3 and pb-6 keep
                        the first and last rows clear of them at either end (#11829 SU1, SU2). */}
                    <div
                        hidden={emailOpen}
                        className="no-scrollbar mt-1 min-h-0 w-full flex-1 overflow-y-auto pb-6 pt-3 [mask-image:linear-gradient(to_bottom,transparent,black_12px,black_calc(100%-24px),transparent)]"
                    >
                        <QrLoginTabs />

                        <div className="mt-3 space-y-2.5 md:mt-4">
                            <LoginButton source={Source.Google} variant="row" signInWith={onSignIn} />
                            <LoginButton source={Source.Twitter} variant="row" signInWith={onSignIn} />
                            <LoginButton source={Source.Email} variant="row" onSelect={openEmail} />
                        </div>

                        {/* the underline sits below the text box; keep room for it at the bottom of the scroll area */}
                        <div className="mt-3 pb-2 text-center md:mt-4">
                            <ClickableButton
                                type="button"
                                touchTarget
                                className="text-sm font-medium text-[#6b6b6b] underline underline-offset-2"
                                aria-expanded={expanded}
                                onClick={toggleExpanded}
                            >
                                {expanded ? <Trans>Fewer social options</Trans> : <Trans>More social options</Trans>}
                            </ClickableButton>
                        </div>

                        <AnimatePresence initial={false}>
                            {expanded ? (
                                <motion.div
                                    ref={moreRef}
                                    key="more-social-options"
                                    className="overflow-hidden"
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.25, ease: 'easeOut' }}
                                    onAnimationComplete={() => {
                                        // Figma: the card content scrolls up so the list is in view, the QR
                                        // code peeking above; bring it in once it has its final height
                                        moreRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
                                    }}
                                >
                                    {/* the same full-width rows as Google and Email, not centred pills of
                                        uneven widths (#11829 SU6) */}
                                    <div className="mt-4 space-y-2.5 pb-2">
                                        {MORE_SOCIAL_SOURCES.map((source) => (
                                            <LoginButton
                                                key={source}
                                                variant="row"
                                                source={source}
                                                returnStep={SignupStep.LoginSocialPlatform}
                                                signInWith={onSignIn}
                                            />
                                        ))}
                                    </div>
                                </motion.div>
                            ) : null}
                        </AnimatePresence>
                    </div>
                </div>
            </Card>
        </ShadowInAndOut>
    );
}
