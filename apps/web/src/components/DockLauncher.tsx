'use client';

import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode, type Ref } from 'react';

import type { DockLauncherPlacement } from '#/helpers/resolveDockLayout.js';
import { resolveDockLauncherMotion } from '#/helpers/resolveDockMotion.js';
import { useHasPainted } from '#/hooks/useHasPainted.js';

interface DockLauncherProps {
    /** Where the dock layout put this launcher in the stack. */
    placement: DockLauncherPlacement;
    /** Accessible name of the button, also its tooltip. */
    label: string;
    /** Small indicator pinned to the top-right corner (e.g. a streaming spinner). */
    badge?: ReactNode;
    buttonRef?: Ref<HTMLButtonElement>;
    /**
     * False while its window is expanded: the window has grown out of it, so it hands over to the
     * window at once and comes back only when the collapsing window lands on it (`resolveDockMotion`).
     */
    isActive?: boolean;
    /**
     * Shown on the first frame after mount; from the next frame on it follows `isActive`. True with
     * an inactive launcher hands over from a launcher that just stood here (the one the user clicked
     * to open the window). Defaults to `isActive`: no animation on mount, as on page load.
     */
    initiallyShown?: boolean;
    onClick: () => void;
    /** The pointer or keyboard focus reached the button, e.g. to warm up what a click loads. */
    onIntent?: () => void;
    /** Inside the round button: an icon or avatar. */
    children: ReactNode;
}

/**
 * A 48px launcher button in the dock's stack, styled like the Firefly Wallet's floating button.
 * Shared by `DockPanel` (a minimized or overflowed window) and hosts that show a launcher before
 * any window exists, so those need not load the window's chrome or content.
 *
 * Rendered inside `DockContainer`, which sets the `--dock-inset` it is positioned against.
 */
export const DockLauncher = memo(function DockLauncher({
    placement,
    label,
    badge,
    buttonRef,
    isActive = true,
    initiallyShown = isActive,
    onClick,
    onIntent,
    children,
}: DockLauncherProps) {
    const hasPainted = useHasPainted();
    const isShown = hasPainted ? isActive : initiallyShown;
    const motion = resolveDockLauncherMotion(placement.right, placement.bottom, isShown);

    return (
        <div
            // Out of reach and out of the accessibility tree while its window is expanded.
            inert={!isActive}
            aria-hidden={isActive ? undefined : true}
            // Anchored at the stack's corner (above a page's fixed bottom action bar, like the wallet's
            // floating button) and moved to its place by transform, so the stack can rearrange
            // while windows open and close without a layout per frame.
            className="pointer-events-auto absolute bottom-[var(--mobile-bottom-bar-height,0px)] right-[var(--dock-inset)] size-12"
            style={motion.slot}
        >
            <Tooltip content={label} placement="left">
                <button
                    ref={buttonRef}
                    type="button"
                    aria-label={label}
                    // Styled like the Firefly Wallet's floating button.
                    className={cn(
                        'flex size-12 items-center justify-center overflow-hidden rounded-2xl bg-lightBg text-main shadow-lg',
                        { 'pointer-events-none': !isShown },
                    )}
                    style={motion.button}
                    onClick={onClick}
                    onPointerEnter={onIntent}
                    onFocus={onIntent}
                >
                    {children}
                </button>
            </Tooltip>
            {badge ? (
                // Fades with the button, so it neither arrives before a collapsing window lands nor
                // lingers after the launcher hands over to it.
                <span className="pointer-events-none absolute -right-1 -top-1 flex" style={motion.button}>
                    {badge}
                </span>
            ) : null}
        </div>
    );
});

/**
 * The dock's fixed bottom-right container, at the wallet drawer's width and inset.
 *
 * z-[39]: mounted outside the page's `relative z-10` wrapper (see `app/layout-body.tsx`), so this
 * paints above the closed wallet (z-30) and page chrome, below modals (z-40) and the open wallet
 * (z-50).
 */
export const DockContainer = memo(function DockContainer({ children }: { children: ReactNode }) {
    return (
        // --dock-inset mirrors the wallet drawer's `right-4 lg:right-0`.
        <div className="pointer-events-none fixed bottom-0 left-1/2 z-[39] h-0 w-full max-w-[var(--app-frame-max-width,1265px)] -translate-x-1/2 [--dock-inset:16px] max-md:hidden lg:[--dock-inset:0px]">
            {children}
        </div>
    );
});
