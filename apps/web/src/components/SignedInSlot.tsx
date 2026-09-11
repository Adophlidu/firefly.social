'use client';

import { memo, type ReactNode } from 'react';

import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

interface SignedInSlotProps {
    /** The resolved session flag, e.g. `useIsLogin()`. Only trusted once the client has mounted. */
    signedIn: boolean;
    /** Rendered instead of `children` while the session is unknown. Must match the children's height. */
    placeholder?: ReactNode;
    children?: ReactNode;
}

/**
 * Renders signed-in-only UI without letting the session decide the shell's structure.
 *
 * While the session is unknown the placeholder is rendered inside a `display: contents` wrapper
 * (transparent to flex/grid parents) carrying `data-session-only`. The rule in globals.css hides
 * that wrapper for visitors without the session hint cookie — its specificity (0,2,1) outranks the
 * `.contents` utility (0,1,0), so the hint wins over the display. Visitors with the hint keep the
 * reserved space, so the first paint already has the shape the hydrated app settles into.
 */
export const SignedInSlot = memo(function SignedInSlot({ signedIn, placeholder, children }: SignedInSlotProps) {
    const state = useSignedInSlotState(signedIn);

    if (state === 'signed-in') return children;
    if (state === 'signed-out') return null;

    return (
        <div className="contents" data-session-only="">
            {placeholder ?? children}
        </div>
    );
});
