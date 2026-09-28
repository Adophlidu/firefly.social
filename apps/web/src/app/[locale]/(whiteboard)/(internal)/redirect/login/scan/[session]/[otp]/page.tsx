'use client';

import { useRouter } from '@bprogress/next';
import FireflyIcon from '@dimensiondev/assets/logo.svg';
import { AsyncStatus } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { bom } from '@dimensiondev/utils/bom';
import { use } from 'react';

import { getSignupRedirectPath } from '#/helpers/getSignupRedirectPath.js';
import { buildSignupPath, SIGNUP_NEXT_PARAM } from '#/helpers/signupNextPath.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { usePollingAppScanLogin } from '#/hooks/usePollingAppScanLogin.js';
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

    // Anything but a login goes back to /signup so the visitor can retry, keeping the
    // `?next=` the modal carried over.
    const backToSignup = () => {
        router.replace(buildSignupPath(new URLSearchParams(bom.location?.search).get(SIGNUP_NEXT_PARAM)));
    };

    usePollingAppScanLogin(otp, session, {
        enabled: ready,
        onSuccess() {
            // The hint cookie is already `1` here, but `/` would still be a proxy round trip;
            // go where the signup page sends a signed-in visitor.
            router.replace(getSignupRedirectPath());
        },
        onCancel: backToSignup,
        onExpired: backToSignup,
        onFailure: backToSignup,
    });

    return (
        <div className="fixed inset-0 z-10 flex h-screen items-center justify-center">
            <FireflyIcon className="size-24 animate-pulse" />
        </div>
    );
}
