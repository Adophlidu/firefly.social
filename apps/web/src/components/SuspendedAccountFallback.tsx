'use client';

import SuspendedSVG from '@dimensiondev/assets/suspended.svg';
import { useBodyLock } from '@dimensiondev/hooks/useBodyLock';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useLayoutEffect } from 'react';

export function SuspendedAccountFallback() {
    useLayoutEffect(() => {
        window.scrollTo(0, 0);
    }, []);
    useBodyLock(true);

    return (
        <div className="relative flex h-screen w-full flex-col">
            <NoResultsFallback
                fill
                illustration={SuspendedSVG}
                message={<Trans>Suspended</Trans>}
                description={<Trans>The content of this account is currently unavailable</Trans>}
            />
        </div>
    );
}
