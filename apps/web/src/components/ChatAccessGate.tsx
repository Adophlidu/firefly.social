'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { useIsChatWhitelisted } from '#/hooks/useIsChatWhitelisted.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export const ChatAccessGate = memo(function ChatAccessGate({ children }: { children: ReactNode }) {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const isWhitelisted = useIsChatWhitelisted();

    // The UID lives in the persisted store; wait for it so whitelisted users never see the message flash.
    if (!hydrated) {
        return (
            <div role="status" aria-busy className="flex h-dvh w-full items-center justify-center">
                <LoadingIcon size={28} className="text-second" />
            </div>
        );
    }

    if (!isWhitelisted) {
        return (
            <div className="flex h-dvh w-full items-center justify-center px-4">
                <NoResultsFallback message={<Trans>Chat is currently available to invited users only.</Trans>} />
            </div>
        );
    }

    return children;
});
