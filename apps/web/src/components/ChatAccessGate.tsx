'use client';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { Trans } from '@lingui/react/macro';
import { usePathname } from 'next/navigation.js';
import { memo, type ReactNode, useEffect, useState } from 'react';

import { AmbientBackground } from '#/components/AmbientBackground.js';
import { ChatAccessPlaceholder } from '#/components/ChatAccessPlaceholder.js';
import { ChatInviteCodeModal } from '#/components/ChatInviteCodeModal.js';
import { ChatRedeemCodeFromUrl } from '#/components/ChatRedeemCodeFromUrl.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { useChatAccess } from '#/hooks/useChatAccess.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/** Centers a gate dialog over the blurred chat placeholder. */
function GateOverlay({ children }: { children: ReactNode }) {
    return (
        <div className="relative h-dvh w-full overflow-hidden">
            <ChatAccessPlaceholder />
            <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-primaryBottom/30 px-4 py-6">
                {children}
            </div>
        </div>
    );
}

export const ChatAccessGate = memo(function ChatAccessGate({ children }: { children: ReactNode }) {
    const pathname = stripLocalePathname(usePathname());
    // Public share snapshots are readable without access (the share id is
    // the credential); still paint the ambient layer behind the iframe.
    const isPublicShare = pathname.startsWith('/chat/share/');
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const { isLogin, hasAccess, isLoading } = useChatAccess();
    const signedOut = hydrated && !isLogin && !isPublicShare;
    // `undefined` until the URL is read; `null` when the link carries no invite code.
    const [urlCode, setUrlCode] = useState<string | null | undefined>(undefined);

    useEffect(() => {
        const url = new URL(window.location.href);
        const code = isPublicShare ? null : url.searchParams.get('code');
        if (code !== null) {
            // Drop it from the address bar so a reload or a shared URL does not redeem again.
            url.searchParams.delete('code');
            window.history.replaceState(window.history.state, '', url);
        }
        setUrlCode(code);
    }, [isPublicShare]);

    useEffect(() => {
        if (signedOut) openLoginModalWithGuard();
    }, [signedOut]);

    if (isPublicShare) {
        return (
            <>
                <AmbientBackground />
                {children}
            </>
        );
    }

    // The UID lives in the persisted store; wait for it so users with access never see the gate flash.
    if (!hydrated || isLoading || urlCode === undefined) {
        return (
            <div role="status" aria-busy className="flex h-dvh w-full items-center justify-center">
                <LoadingIcon size="lg" className="text-second" />
            </div>
        );
    }

    // An invite link (`/chat?code=XXXXXX`) redeems in its own dialog. Leaving that
    // dialog shows chat, or the grant modal when the account still has no access.
    if (isLogin && urlCode) {
        return (
            <GateOverlay>
                <ChatRedeemCodeFromUrl code={urlCode} hasAccess={hasAccess} onDone={() => setUrlCode(null)} />
            </GateOverlay>
        );
    }

    // Rendered here, under the persistent chat layout, so `/chat` <-> `/chat/[sessionId]`
    // navigations can fade the ambient layer out; gated users get a still background.
    if (hasAccess) {
        return (
            <>
                <AmbientBackground />
                {children}
            </>
        );
    }

    return (
        <GateOverlay>
            {isLogin ? (
                <ChatInviteCodeModal />
            ) : (
                <ActionButton className="w-auto flex-none px-6" onClick={() => openLoginModalWithGuard()}>
                    <Trans>Log in to use Firefly AI</Trans>
                </ActionButton>
            )}
        </GateOverlay>
    );
});
