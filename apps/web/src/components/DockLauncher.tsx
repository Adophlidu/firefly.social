'use client';

import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { memo, type ReactNode, type Ref } from 'react';

import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

interface DockLauncherProps {
    /** Where the dock layout put this launcher in the stack. */
    placement: Extract<DockPlacement, { type: 'launcher' }>;
    /** Accessible name of the button, also its tooltip. */
    label: string;
    /** Small indicator pinned to the top-right corner (e.g. a streaming spinner). */
    badge?: ReactNode;
    buttonRef?: Ref<HTMLButtonElement>;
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
    onClick,
    onIntent,
    children,
}: DockLauncherProps) {
    return (
        <div
            className="pointer-events-auto absolute size-12 transition-[right,bottom] duration-300"
            style={{
                right: `calc(var(--dock-inset) + ${placement.right}px)`,
                // Above a page's fixed bottom action bar, like the wallet's floating button.
                bottom: `calc(var(--mobile-bottom-bar-height, 0px) + ${placement.bottom}px)`,
            }}
        >
            <Tooltip content={label} placement="left">
                <button
                    ref={buttonRef}
                    type="button"
                    aria-label={label}
                    className="flex size-12 items-center justify-center overflow-hidden rounded-2xl bg-lightBg text-main shadow-lg"
                    onClick={onClick}
                    onPointerEnter={onIntent}
                    onFocus={onIntent}
                >
                    {children}
                </button>
            </Tooltip>
            {badge ? <span className="pointer-events-none absolute -right-1 -top-1 flex">{badge}</span> : null}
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
        <div className="pointer-events-none fixed bottom-0 left-1/2 z-[39] h-0 w-full max-w-[1265px] -translate-x-1/2 [--dock-inset:16px] max-md:hidden lg:[--dock-inset:0px]">
            {children}
        </div>
    );
});
