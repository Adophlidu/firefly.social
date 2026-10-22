'use client';

import { SignupStep, Source } from '@dimensiondev/enums';
import { BackButton } from '@dimensiondev/ui/BackButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { useEffect, useRef } from 'react';

import { Card, CardOverlay } from '#/app/[locale]/(whiteboard)/components/Signup/Card.js';
import { LoggedInProfileThirdParty } from '#/app/[locale]/(whiteboard)/components/Signup/LoggedInProfiles.js';
import { LoginButton } from '#/app/[locale]/(whiteboard)/components/Signup/LoginButton.js';
import { ShadowInAndOut } from '#/app/[locale]/(whiteboard)/components/Signup/ShadowInAndOut.js';
import { SquareButton } from '#/app/[locale]/(whiteboard)/components/Signup/SquareButton.js';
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
                        {onBack ? (
                            <BackButton
                                className="-m-1.5 hover:bg-black/5 active:bg-black/5"
                                IconProps={{ className: 'text-[#171717]' }}
                                onClick={onBack}
                            />
                        ) : null}
                    </div>
                    <div className="no-scrollbar min-h-0 w-full flex-1 overflow-y-auto">
                        <div className="mt-4 text-center">
                            <h1 className="text-2xl font-semibold text-[#171717]">
                                <Trans>Add your Email</Trans>
                            </h1>
                            <p className="mt-2 text-sm font-medium text-[#6b6b6b]">
                                <Trans>
                                    To enhance your account security and ensure you receive critical notifications.
                                </Trans>
                            </p>
                        </div>
                        <div className="mt-6 space-y-3">
                            <LoginButton source={Source.Google} variant="row" returnStep={SignupStep.AddEmail} />
                            <LoginButton source={Source.Email} variant="row" returnStep={SignupStep.AddEmail} />
                        </div>
                        <div className="mt-6 flex flex-wrap justify-center gap-6">
                            <LoggedInProfileThirdParty source={Source.Google} />
                            <LoggedInProfileThirdParty source={Source.Email} />
                        </div>
                    </div>
                    <div className="h-14 w-full shrink-0 bg-white pt-2 text-center">
                        <SquareButton colorMode="dark" onClick={() => onNext()}>
                            <span className="text-base font-medium text-white">
                                <Trans>Add Later</Trans>
                            </span>
                        </SquareButton>
                    </div>
                </div>
            </Card>
        </ShadowInAndOut>
    );
}
