'use client';

import FireflyLogo from '@dimensiondev/assets/firefly-small.svg';
import ShadowLeftArrow from '@dimensiondev/assets/left-arrow-shadow.svg';
import OrbLogo from '@dimensiondev/assets/orb.svg';
import QrScan from '@dimensiondev/assets/qr-scan.svg';
import { AsyncStatus, LensSignType, type SocialSource, Source } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { type ReactNode, useEffect } from 'react';

import { Card } from '#/app/[locale]/(whiteboard)/components/Signup/Card.js';
import {
    LoggedInProfiles,
    LoggedInProfilesThirdParty,
} from '#/app/[locale]/(whiteboard)/components/Signup/LoggedInProfiles.js';
import { LoginButton } from '#/app/[locale]/(whiteboard)/components/Signup/LoginButton.js';
import { ShadowInAndOut } from '#/app/[locale]/(whiteboard)/components/Signup/ShadowInAndOut.js';
import { SquareButton } from '#/app/[locale]/(whiteboard)/components/Signup/SquareButton.js';
import { activateWalletStack } from '#/controllers/activateWalletStack.js';
import { openAndWaitForCloseLoginModal } from '#/controllers/openLoginModal.js';
import { openAndWaitForCloseSignInWithFireflyAppModal } from '#/controllers/openSignInWithFireflyAppModal.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { autoLoginLensAccountsInSignup } from '#/providers/lens/autoLoginLensAccountsInSignup.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useThirdPartyProfileStore } from '#/store/useProfileStore/useThirdPartyProfileStore.js';

interface SocialLoginPageProps {
    /** the flow is deciding where the visitor goes, or already navigating away */
    busy: boolean;
    onBack: () => void;
    onSignIn: (openModal: () => Promise<unknown>) => Promise<void>;
    onNext: () => Promise<void>;
}

interface QrScanLoginProps {
    logo: ReactNode;
    title: ReactNode;
    description: ReactNode;
    onLogin: () => void;
}

function QrScanLogin({ logo, title, description, onLogin }: QrScanLoginProps) {
    return (
        <motion.button
            whileTap={{ scale: 0.95 }}
            className="flex w-full cursor-pointer items-center gap-6 rounded-xl p-4"
            style={{
                backgroundColor: 'rgba(124, 127, 163, 0.06)',
            }}
            onClick={onLogin}
        >
            <div className="flex min-w-0 flex-1 items-center gap-3">
                {logo}
                <div className="text-left">
                    <p className="text-base font-semibold text-main">{title}</p>
                    <p className="text-sm text-second">{description}</p>
                </div>
            </div>
            <QrScan width={28} height={28} className="shrink-0" />
        </motion.button>
    );
}

export function SocialLoginPage({ busy, onBack, onSignIn, onNext }: SocialLoginPageProps) {
    // Reaching the login step is the first point a wallet flow (Lens / wallet
    // connect) can be triggered on /signup. Mount the deferred wallet stack now,
    // before any login modal opens, so the wagmi/AppKit context is ready without
    // racing the modal open. Off first paint (the Welcome step), the stack — and
    // its ~wallet chunks — stay unloaded.
    useEffect(() => {
        void activateWalletStack();
    }, []);

    const isLogin = useIsLogin();
    const { status: fireflyStatus } = useFireflyProfileStore();
    const isSyncing = useAsyncStatusAll();
    const { accounts } = useThirdPartyProfileStore();

    const canGoNext = isLogin || accounts.length > 0;
    // A login modal that is still signing in shows its own spinner; underneath it the Next
    // button only refuses clicks, it does not spin a second one.
    const signingIn = isSyncing || fireflyStatus === AsyncStatus.Pending;

    useEffect(() => {
        return useFireflyProfileStore.subscribe((state, prevState) => {
            const currentId = state.currentProfileSession?.profileId;
            const prevId = prevState.currentProfileSession?.profileId;
            if (!currentId || currentId === prevId) return;

            autoLoginLensAccountsInSignup({ fireflyAccountId: currentId.toString() });
        });
    }, []);

    const signInWithSource = (source: SocialSource) =>
        onSignIn(() => openAndWaitForCloseLoginModal({ source, options: { noBackButton: true } }));

    return (
        <ShadowInAndOut className="absolute inset-0 z-1 flex items-center justify-center overflow-hidden">
            <Card>
                <div className="flex h-full flex-col p-3 md:p-12">
                    <div className="shrink-0 bg-white">
                        <motion.button whileTap={{ scale: 0.8 }} onClick={onBack}>
                            <ShadowLeftArrow width={24} height={24} />
                        </motion.button>
                    </div>
                    <div className="no-scrollbar min-h-0 w-full flex-1 overflow-y-auto">
                        <div className="mt-6 text-center">
                            <h1 className="text-2xl font-semibold text-[#171717]">
                                <Trans>Pick a way to sign in</Trans>
                            </h1>
                            <p className="mt-2 text-sm font-medium text-[#6b6b6b]">
                                <Trans>Scan with your phone, or connect instantly via social.</Trans>
                            </p>
                        </div>

                        <div className="mt-6 space-y-2">
                            <QrScanLogin
                                logo={
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white">
                                        <FireflyLogo width={23} height={30} />
                                    </div>
                                }
                                title={<Trans>Firefly Mobile</Trans>}
                                description={<Trans>Scan QR code to access your account</Trans>}
                                onLogin={() => onSignIn(() => openAndWaitForCloseSignInWithFireflyAppModal())}
                            />
                            <QrScanLogin
                                logo={<OrbLogo className="shrink-0" width={40} height={40} />}
                                title={<Trans>Orb Mobile</Trans>}
                                description={<Trans>Scan QR code to access your account</Trans>}
                                onLogin={() =>
                                    onSignIn(() =>
                                        openAndWaitForCloseLoginModal({
                                            source: Source.Lens,
                                            options: {
                                                noBackButton: true,
                                                expectedLensSignType: LensSignType.OrbScan,
                                            },
                                        }),
                                    )
                                }
                            />
                        </div>

                        <div className="mt-6">
                            <p className="text-center text-sm font-medium text-[#6b6b6b]">
                                <Trans>Social accounts</Trans>
                            </p>
                            <div className="mt-6 flex flex-wrap justify-center gap-2 md:gap-6">
                                <LoggedInProfiles source={Source.Twitter} />
                                <LoginButton source={Source.Twitter} onClick={() => signInWithSource(Source.Twitter)} />

                                <LoggedInProfiles source={Source.Lens} />
                                <LoginButton source={Source.Lens} onClick={() => signInWithSource(Source.Lens)} />

                                <LoggedInProfiles source={Source.Farcaster} />
                                <LoginButton
                                    source={Source.Farcaster}
                                    onClick={() => signInWithSource(Source.Farcaster)}
                                />

                                <LoggedInProfiles source={Source.Bsky} />
                                <LoginButton source={Source.Bsky} onClick={() => signInWithSource(Source.Bsky)} />

                                <LoggedInProfilesThirdParty />
                                <LoginButton
                                    source="other"
                                    onClick={() =>
                                        onSignIn(() =>
                                            openAndWaitForCloseLoginModal({ options: { hideSocialLogin: true } }),
                                        )
                                    }
                                />
                            </div>
                        </div>
                    </div>
                    <div className="h-14 w-full shrink-0 bg-white pt-2 text-center">
                        <SquareButton disabled={!canGoNext || signingIn} loading={busy} onClick={() => onNext()}>
                            <span className="text-base font-medium">
                                <Trans>Next</Trans>
                            </span>
                        </SquareButton>
                    </div>
                </div>
            </Card>
        </ShadowInAndOut>
    );
}
