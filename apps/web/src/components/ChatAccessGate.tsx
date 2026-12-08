'use client';

import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect, useState } from 'react';

import { AmbientBackground } from '#/components/AmbientBackground.js';
import { ChatAccessPlaceholder } from '#/components/ChatAccessPlaceholder.js';
import { CHAT_GATE_CARD_CLASS_NAME, ChatInviteCodeModal } from '#/components/ChatInviteCodeModal.js';
import { ChatRedeemCodeFromUrl } from '#/components/ChatRedeemCodeFromUrl.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { usePathname } from '#/esm/navigation.js';
import { useChatAccess } from '#/hooks/useChatAccess.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/**
 * Signed-out `/chat` stays on the page. Opening it must not send the visitor to
 * `/signup`; the button starts login, the same way messages does.
 */
const SignedOutState = memo(function SignedOutState() {
    return (
        <div className="flex size-full flex-col items-center justify-center px-6 text-center">
            <div className="grid size-16 place-items-center rounded-full bg-lightBg text-main">
                <FireflyAiIcon width={28} height={28} />
            </div>
            <h1 className="mt-5 text-xl font-extrabold text-main">
                <Trans>Sign in to use Firefly AI</Trans>
            </h1>
            <p className="mt-2 max-w-sm text-sm leading-6 text-second">
                <Trans>Your chats follow your Firefly account.</Trans>
            </p>
            <ActionButton className="mt-6 w-auto flex-none px-5" onClick={() => openLoginModalWithGuard()}>
                <Trans>Sign in</Trans>
            </ActionButton>
        </div>
    );
});

/** The quota request failed, so access is unknown; offer a retry instead of spinning. */
const QuotaErrorState = memo(function QuotaErrorState({
    retrying,
    onRetry,
}: {
    retrying: boolean;
    onRetry: () => void;
}) {
    return (
        <div role="alert" className={CHAT_GATE_CARD_CLASS_NAME}>
            <h2 className="text-xl font-bold text-main">
                <Trans>Failed to load Firefly AI</Trans>
            </h2>
            <p className="mx-auto mt-2 max-w-[340px] text-sm font-medium leading-[22.75px] text-second">
                <Trans>Check your connection and try again.</Trans>
            </p>
            <ActionButton className="mt-6" loading={retrying} onClick={onRetry}>
                <Trans>Retry</Trans>
            </ActionButton>
        </div>
    );
});

/**
 * Phones only: `/chat` has no header or tab bar of its own, so a gated page had no way back but the
 * browser's. This opens the navigation drawer, like the settings header's menu button.
 */
function GateMenuButton() {
    const { updateSidebarOpen } = useNavigatorState();
    return (
        <IconButton
            icon={MenuIcon}
            label={t`Menu`}
            size="lg"
            className="absolute left-4 top-3 z-10 text-main md:hidden"
            onClick={() => updateSidebarOpen(true)}
        />
    );
}

/** Centers a gate dialog over the blurred chat placeholder. */
function GateOverlay({ children }: { children: ReactNode }) {
    return (
        <div className="relative h-dvh w-full overflow-hidden">
            <ChatAccessPlaceholder />
            <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-primaryBottom/30 px-4 py-6">
                {children}
            </div>
            <GateMenuButton />
        </div>
    );
}

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// with every RSC payload, which drops the state Next kept in the hidden page (#12805).
export function ChatAccessGate({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    // Public share snapshots are readable without access (the share id is
    // the credential); still paint the ambient layer behind the iframe.
    const isPublicShare = pathname.startsWith('/chat/share/');
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const { isLogin, hasAccess, isLoading, error, isRetrying, retry } = useChatAccess();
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

    if (isPublicShare) {
        return (
            <>
                <AmbientBackground />
                {children}
            </>
        );
    }

    const loadingState = (
        <div role="status" aria-busy className="flex h-dvh w-full items-center justify-center">
            <LoadingIcon size="lg" className="text-second" />
        </div>
    );

    // The UID lives in the persisted store; wait for it so users with access never see the gate flash.
    if (!hydrated || urlCode === undefined) return loadingState;

    if (!isLogin) {
        return (
            <div className="relative h-dvh min-h-0 w-full overflow-hidden bg-primaryBottom">
                <SignedOutState />
                <GateMenuButton />
            </div>
        );
    }

    // An invite link (`/chat?code=XXXXXX`) redeems in its own dialog, without waiting
    // for the quota. Leaving it shows chat, or the grant modal when the account still has no access.
    if (urlCode) {
        return (
            <GateOverlay>
                <ChatRedeemCodeFromUrl code={urlCode} onDone={() => setUrlCode(null)} />
            </GateOverlay>
        );
    }

    if (isLoading) return loadingState;

    if (error) {
        return (
            <GateOverlay>
                <QuotaErrorState retrying={isRetrying} onRetry={() => void retry().catch(() => {})} />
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
            <ChatInviteCodeModal />
        </GateOverlay>
    );
}
