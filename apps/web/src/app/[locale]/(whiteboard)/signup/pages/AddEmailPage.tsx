'use client';

import { SignupStep, Source } from '@dimensiondev/enums';
import { BackButton } from '@dimensiondev/ui/BackButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Card, CardOverlay } from '#/app/[locale]/(whiteboard)/components/Signup/Card.js';
import { LoggedInProfileThirdParty } from '#/app/[locale]/(whiteboard)/components/Signup/LoggedInProfiles.js';
import { LoginButton } from '#/app/[locale]/(whiteboard)/components/Signup/LoginButton.js';
import { ShadowInAndOut } from '#/app/[locale]/(whiteboard)/components/Signup/ShadowInAndOut.js';
import { SignupEmailStep } from '#/app/[locale]/(whiteboard)/signup/components/SignupEmailStep.js';
import { queryClient } from '#/configs/queryClient.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';
import { hasEmailConnection } from '#/helpers/resolveNextSignupStep.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';

interface AddEmailPageProps {
    busy: boolean;
    /** undefined when there is no earlier check step to go back to */
    onBack?: () => void;
    onNext: () => Promise<void>;
}

/** Step 2.1 (FW-8177): recommend an email; skippable with "Add Later". */
export function AddEmailPage({ busy, onBack, onNext }: AddEmailPageProps) {
    const { data } = useAllConnections();
    const advanced = useRef(false);

    // The check is done the moment an email is bound: a verified passcode, or a Google
    // authorization whose redirect brought the page back here, moves on by itself.
    useEffect(() => {
        if (!data || advanced.current || !hasEmailConnection(data.__origin__)) return;
        advanced.current = true;
        void onNext();
    }, [data, onNext]);

    // Email opens its form inside the card; once connected, the refetch below lets the
    // effect above move on
    const [emailOpen, setEmailOpen] = useState(false);
    const onEmailConnected = useCallback(() => {
        setEmailOpen(false);
        void queryClient.refetchQueries({ queryKey: queryMyAllConnections.queryKey });
    }, []);

    // a new view moves focus to its heading; the email form focuses its own field instead
    const headingRef = useRef<HTMLHeadingElement>(null);
    useEffect(() => {
        if (!emailOpen) headingRef.current?.focus({ preventScroll: true });
    }, [emailOpen]);

    return (
        <ShadowInAndOut className="absolute inset-0 z-1 flex items-center justify-center overflow-hidden">
            <Card>
                {busy ? (
                    <CardOverlay className="flex items-center justify-center bg-white/80">
                        <LoadingIcon size="xl" className="text-[#171717]" />
                    </CardOverlay>
                ) : null}
                <div className="flex h-full flex-col p-3 md:p-12">
                    <div className="flex h-6 shrink-0 items-center bg-white">
                        {emailOpen || onBack ? (
                            <BackButton
                                className="-m-1.5 hover:bg-black/5 active:bg-black/5"
                                IconProps={{ className: 'text-[#171717]' }}
                                onClick={emailOpen ? () => setEmailOpen(false) : onBack}
                            />
                        ) : null}
                    </div>
                    <div className="mt-4 shrink-0 text-center">
                        <h1
                            ref={headingRef}
                            tabIndex={-1}
                            className="text-2xl font-semibold text-[#171717] outline-none"
                        >
                            {emailOpen ? <Trans>Continue with Email</Trans> : <Trans>Add Google or Email</Trans>}
                        </h1>
                        {emailOpen ? null : (
                            <p className="mt-2 text-sm font-medium text-[#6b6b6b]">
                                <Trans>
                                    To enhance your account security and ensure you receive critical notifications.
                                </Trans>
                            </p>
                        )}
                    </div>
                    {emailOpen ? (
                        <SignupEmailStep onConnected={onEmailConnected} />
                    ) : (
                        // no flex-1: "Add Later" follows the options instead of sinking to the card bottom
                        <div className="no-scrollbar mt-6 min-h-0 w-full overflow-y-auto">
                            <div className="space-y-3">
                                <LoginButton source={Source.Google} variant="row" returnStep={SignupStep.AddEmail} />
                                <LoginButton source={Source.Email} variant="row" onSelect={() => setEmailOpen(true)} />
                            </div>
                            <div className="mt-6 flex flex-wrap justify-center gap-6">
                                <LoggedInProfileThirdParty source={Source.Google} />
                                <LoggedInProfileThirdParty source={Source.Email} />
                            </div>
                            {/* skipping is the quiet way out, not the main action (report F-02) */}
                            <div className="mt-6 pb-2 text-center">
                                <ClickableButton
                                    type="button"
                                    touchTarget
                                    className="text-sm font-medium text-[#6b6b6b] underline underline-offset-2"
                                    onClick={() => onNext()}
                                >
                                    <Trans>Add Later</Trans>
                                </ClickableButton>
                            </div>
                        </div>
                    )}
                </div>
            </Card>
        </ShadowInAndOut>
    );
}
