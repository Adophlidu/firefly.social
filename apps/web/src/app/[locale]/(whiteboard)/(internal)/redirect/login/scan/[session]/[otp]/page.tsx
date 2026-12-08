'use client';

import { useRouter } from '@bprogress/next';
import FireflyIcon from '@dimensiondev/assets/logo.svg';
import { AsyncStatus } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { bom } from '@dimensiondev/utils/bom';
import { Trans } from '@lingui/react/macro';
import { use, useState } from 'react';

import { ConfirmLoginLink } from '#/components/Login/ConfirmLoginLink.js';
import { getSignupRedirectPath } from '#/helpers/getSignupRedirectPath.js';
import { isScanLoginFromThisBrowser } from '#/helpers/scanLoginIntent.js';
import { buildSignupPath, SIGNUP_NEXT_PARAM } from '#/helpers/signupNextPath.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { usePollingAppScanLogin } from '#/hooks/usePollingAppScanLogin.js';
import { resolveSignupReturnPath } from '#/services/resolveSignupReturnPath.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export default function Page({
    params,
}: LayoutProps<{
    session: string;
    otp: string;
}>) {
    const router = useRouter();
    const { session, otp } = use(params);

    // This page is a fresh document load and the app has usually confirmed already, so the
    // login would start within a second of mount. Let the Firefly store finish hydrating and
    // its rehydrate handler settle first (it resumes or clears whatever session a previous
    // attempt left behind); a login racing that handler is superseded and fails.
    const fireflyHydrated = usePersistHydrated(useFireflyProfileStore);
    const fireflyStatus = useFireflyProfileStore.use.status();
    const ready = fireflyHydrated && fireflyStatus === AsyncStatus.Idle;

    // The URL alone is enough to sign in, so a session this browser did not create (the link was
    // sent by someone, or the app opened another browser) waits for a click. Nothing is polled
    // before that: the backend hands out the confirmed login once.
    const [confirmed, setConfirmed] = useState(false);
    const needsConfirm = ready && !confirmed && !isScanLoginFromThisBrowser(session);

    // Anything but a login goes back to the /signup step the QR code was shown on, or to the
    // signup page so the visitor can retry, keeping the `?next=` the modal carried over.
    const backToSignup = () => {
        router.replace(
            resolveSignupReturnPath(buildSignupPath(new URLSearchParams(bom.location?.search).get(SIGNUP_NEXT_PARAM))),
        );
    };

    usePollingAppScanLogin(otp, session, {
        enabled: ready && !needsConfirm,
        onSuccess() {
            // Back into the /signup step that showed the QR code so the flow can run its checks;
            // from the login modal there is none, so go where the signup page sends a signed-in
            // visitor (the hint cookie is already `1`, but `/` would still be a proxy round trip).
            router.replace(resolveSignupReturnPath(getSignupRedirectPath()));
        },
        onCancel: backToSignup,
        onExpired: backToSignup,
        onFailure: backToSignup,
    });

    if (needsConfirm) {
        return (
            <ConfirmLoginLink
                title={<Trans>Sign in with the Firefly app?</Trans>}
                description={
                    <Trans>
                        Continue only if you just confirmed this sign-in in your Firefly app. If someone sent you this
                        link, cancel.
                    </Trans>
                }
                onCancel={backToSignup}
                onContinue={() => setConfirmed(true)}
            />
        );
    }

    return (
        <div className="fixed inset-0 z-10 flex h-screen items-center justify-center">
            <FireflyIcon className="size-24 animate-pulse" />
        </div>
    );
}
