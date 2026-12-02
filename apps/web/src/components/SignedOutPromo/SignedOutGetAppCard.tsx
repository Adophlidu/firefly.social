'use client';

import { GetAppQRCodeCard } from '@dimensiondev/ui/signed-out/GetAppQRCodeCard';
import { memo } from 'react';

import { usePathname } from '#/esm/navigation.js';
import { buildDownloadAppLink } from '#/helpers/downloadAppLink.js';
import { resolveSignedOutPromo } from '#/helpers/resolveSignedOutPromo.js';
import { useIsSignedIn } from '#/hooks/useIsSignedIn.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

/**
 * Signed-out get-the-app card, sticky at the bottom of the right aside (desktop `lg` only).
 * Not fixed, so scrolling the aside always reveals the footer links (#12578 L3). The code
 * deep-links back to the current page.
 */
export const SignedOutGetAppCard = memo(function SignedOutGetAppCard() {
    const state = useSignedInSlotState(useIsSignedIn());
    const pathname = usePathname();

    if (state !== 'signed-out' || !resolveSignedOutPromo(pathname)) return null;

    return (
        <GetAppQRCodeCard
            className="sticky bottom-6 mt-auto hidden shrink-0 self-end lg:flex"
            value={buildDownloadAppLink(pathname)}
        />
    );
});
