'use client';

import { GetAppQRCodeCard } from '@dimensiondev/ui/signed-out/GetAppQRCodeCard';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { usePathname } from 'next/navigation.js';
import { memo } from 'react';

import { buildDownloadAppLink } from '#/helpers/downloadAppLink.js';
import { useIsSignedIn } from '#/hooks/useIsSignedIn.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

/**
 * The get-the-app card pinned to the bottom-right corner for signed-out visitors on
 * desktop. `lg` is this app's 1280px breakpoint (there is no `xl`), so phone and tablet
 * stay hidden. The code carries the page the visitor is on, e.g. the profile, so the
 * download deep-links back to it. It stays up until the visitor signs in.
 */
export const SignedOutGetAppCard = memo(function SignedOutGetAppCard() {
    const state = useSignedInSlotState(useIsSignedIn());
    const pathname = stripLocalePathname(usePathname());

    if (state !== 'signed-out') return null;

    return (
        <GetAppQRCodeCard
            className="fixed bottom-6 right-6 z-10 hidden lg:flex"
            value={buildDownloadAppLink(pathname)}
        />
    );
});
