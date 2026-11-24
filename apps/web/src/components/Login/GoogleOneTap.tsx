'use client';

import { AsyncStatus, SessionType } from '@dimensiondev/enums';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';
import { memo, useEffect, useState } from 'react';

import { Script } from '#/esm/Script.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { usePersistedProfilesReady } from '#/hooks/usePersistedProfilesReady.js';
import { logger } from '#/libs/Logger.js';
import { connectGoogleIdToken, reportThirdPartySessionError } from '#/services/connectThirdPartySession.js';
import { useThirdPartyProfileStore } from '#/store/useProfileStore/useThirdPartyProfileStore.js';

const GSI_CLIENT_SRC = 'https://accounts.google.com/gsi/client';

// The subset of Google Identity Services this component calls.
// https://developers.google.com/identity/gsi/web/reference/js-reference
interface GoogleAccountsId {
    initialize(config: {
        client_id: string;
        callback: (response: { credential: string }) => void;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
        context?: 'signin' | 'signup' | 'use';
        itp_support?: boolean;
        use_fedcm_for_prompt?: boolean;
    }): void;
    prompt(): void;
    cancel(): void;
}

function getGoogleAccountsId() {
    return (window as Window & { google?: { accounts?: { id?: GoogleAccountsId } } }).google?.accounts?.id;
}

function isInFireflyApp() {
    // Google refuses sign-in inside embedded WebViews.
    return nativeBridgeProvider.supported || document.documentElement.dataset.agent === 'firefly_app';
}

async function signInWithCredential(credential: string) {
    const { __setStatus__ } = useThirdPartyProfileStore.getState();
    __setStatus__(AsyncStatus.Pending);

    try {
        await connectGoogleIdToken(credential);
    } catch (error) {
        logger.error('[GoogleOneTap] sign-in failed', error);
        reportThirdPartySessionError(error, { type: SessionType.Google });
    } finally {
        __setStatus__(AsyncStatus.Idle);
    }
}

// One prompt per page load.
let promptedClientId: string | null = null;
let pendingCancel: number | null = null;

/** Effect cleanup that dismisses the prompt on the next tick, unless the effect remounts first. */
function cancelLater(accountsId: GoogleAccountsId) {
    return () => {
        pendingCancel = window.setTimeout(() => {
            pendingCancel = null;
            try {
                accountsId.cancel();
            } catch (error) {
                logger.error('[GoogleOneTap] failed to cancel the prompt', error);
            }
        }, 0);
    };
}

interface GoogleOneTapProps {
    clientId: string;
}

/**
 * Offers Google One Tap to visitors with no account signed in at all. The ID token it hands
 * back goes through the same Firefly exchange as the "Sign in with Google" redirect.
 */
export const GoogleOneTap = memo(function GoogleOneTap({ clientId }: GoogleOneTapProps) {
    const ready = usePersistedProfilesReady();
    const isLoginSocial = useIsLogin();
    const isLoginFirefly = useIsLoginFirefly();
    const thirdPartyStatus = useThirdPartyProfileStore.use.status();
    const [scriptReady, setScriptReady] = useState(false);

    const signedOut = ready && !isLoginSocial && !isLoginFirefly && thirdPartyStatus !== AsyncStatus.Pending;

    useEffect(() => {
        if (!signedOut || !scriptReady || isInFireflyApp()) return;

        const accountsId = getGoogleAccountsId();
        if (!accountsId) return;

        // Re-prompting on every visit to the page re-runs FedCM (NetworkError / AbortError noise)
        // and GSI warns when initialize() is called more than once.
        if (promptedClientId === clientId) {
            // An immediate remount (Strict Mode) keeps the open prompt.
            if (pendingCancel !== null) {
                window.clearTimeout(pendingCancel);
                pendingCancel = null;
                return cancelLater(accountsId);
            }
            return;
        }

        // GSI is third-party code: a throw here must not reach the page's error boundary.
        try {
            accountsId.initialize({
                client_id: clientId,
                callback: ({ credential }) => void signInWithCredential(credential),
                auto_select: false,
                cancel_on_tap_outside: false,
                context: 'signin',
                itp_support: true,
                use_fedcm_for_prompt: true,
            });
            accountsId.prompt();
            promptedClientId = clientId;
        } catch (error) {
            logger.error('[GoogleOneTap] failed to show the prompt', error);
            return;
        }

        return cancelLater(accountsId);
    }, [clientId, signedOut, scriptReady]);

    if (!clientId || !signedOut) return null;

    return <Script src={GSI_CLIENT_SRC} strategy="afterInteractive" onReady={() => setScriptReady(true)} />;
});
