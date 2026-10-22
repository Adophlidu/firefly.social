'use client';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect } from 'react';

import { AmbientBackground } from '#/components/AmbientBackground.js';
import { ChatAccessPlaceholder } from '#/components/ChatAccessPlaceholder.js';
import { ChatInviteCodeModal } from '#/components/ChatInviteCodeModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { useChatAccess } from '#/hooks/useIsChatWhitelisted.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export const ChatAccessGate = memo(function ChatAccessGate({ children }: { children: ReactNode }) {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const { isLogin, fireflyUID, isWhitelisted, isLoading } = useChatAccess();
    const signedOut = hydrated && !isLogin;

    useEffect(() => {
        if (signedOut) openLoginModalWithGuard();
    }, [signedOut]);

    // The UID lives in the persisted store; wait for it so whitelisted users never see the gate flash.
    if (!hydrated || isLoading) {
        return (
            <div role="status" aria-busy className="flex h-dvh w-full items-center justify-center">
                <LoadingIcon size="lg" className="text-second" />
            </div>
        );
    }

    // Rendered here, under the persistent chat layout, so `/chat` <-> `/chat/[sessionId]`
    // navigations can fade the ambient layer out; gated users get a still background.
    if (isWhitelisted) {
        return (
            <>
                <AmbientBackground />
                {children}
            </>
        );
    }

    return (
        <div className="relative h-dvh w-full overflow-hidden">
            <ChatAccessPlaceholder />
            <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-primaryBottom/30 px-4 py-6">
                {isLogin ? (
                    <ChatInviteCodeModal fireflyUID={fireflyUID} />
                ) : (
                    <ActionButton className="w-auto flex-none px-6" onClick={() => openLoginModalWithGuard()}>
                        <Trans>Log in to use Firefly AI</Trans>
                    </ActionButton>
                )}
            </div>
        </div>
    );
});
