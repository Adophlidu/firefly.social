'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { ChatInviteAccept } from '#/components/ChatInviteAccept.js';
import { CHAT_INVITE_QUERY_PARAM } from '#/helpers/chatInvites.js';
import { useChatAccess } from '#/hooks/useIsChatWhitelisted.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export const ChatAccessGate = memo(function ChatAccessGate({ children }: { children: ReactNode }) {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const { isWhitelisted, isLoading } = useChatAccess();
    // Read after hydration instead of useSearchParams, which needs a Suspense boundary under cacheComponents.
    const inviterUid = hydrated ? new URLSearchParams(window.location.search).get(CHAT_INVITE_QUERY_PARAM) : null;

    // The UID lives in the persisted store; wait for it so whitelisted users never see the message flash.
    if (!hydrated || isLoading) {
        return (
            <div role="status" aria-busy className="flex h-dvh w-full items-center justify-center">
                <LoadingIcon size={28} className="text-second" />
            </div>
        );
    }

    if (!isWhitelisted) {
        return (
            <div className="flex h-dvh w-full items-center justify-center px-4">
                {inviterUid ? (
                    <ChatInviteAccept inviterUid={inviterUid} />
                ) : (
                    <NoResultsFallback message={<Trans>Chat is currently available to invited users only.</Trans>} />
                )}
            </div>
        );
    }

    return children;
});
