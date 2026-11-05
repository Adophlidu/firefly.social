'use client';

import { GetAppQRCodeCard } from '@dimensiondev/ui/signed-out/GetAppQRCodeCard';
import { memo } from 'react';

import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

/**
 * The get-the-app card pinned to the bottom-right corner for signed-out visitors on
 * desktop. `lg` is this app's 1280px breakpoint (there is no `xl`), so phone and tablet
 * stay hidden. It stays up until the visitor signs in.
 */
export const SignedOutGetAppCard = memo(function SignedOutGetAppCard() {
    const state = useSignedInSlotState(useIsLogin());

    if (state !== 'signed-out') return null;

    return <GetAppQRCodeCard className="fixed bottom-6 right-6 z-10 hidden lg:flex" />;
});
