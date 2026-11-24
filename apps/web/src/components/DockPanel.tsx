'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { memo, type ReactNode } from 'react';

import { type DockPlacement, resolveDockColumnOffset } from '#/helpers/resolveDockLayout.js';

interface DockPanelProps {
    /** From `useDockPlacement`: a panel column, a launcher in the stack, or hidden. */
    placement: DockPlacement;
    /** Accessible name of the window region, and of its launcher (also its tooltip). */
    label: string;
    /** Expanded title bar: icon and app title, on the left. */
    icon: ReactNode;
    title: ReactNode;
    /** Extra expanded title-bar buttons, placed before Minimize and Close. */
    actions?: ReactNode;
    /** Inside the round launcher button: an icon or avatar. */
    launcherContent: ReactNode;
    /** Small indicator pinned to the launcher's top-right corner (e.g. a streaming spinner). */
    launcherBadge?: ReactNode;
    onMinimize: () => void;
    /** The launcher was clicked: expand the window and bring it to the front. */
    onRestore: () => void;
    onClose: () => void;
    /** The embedded app; stays mounted while shown as a launcher or hidden. */
    children: ReactNode;
}

const TITLE_BUTTON_CLASS = 'border border-secondaryLine bg-bg';

/**
 * Shared chrome of the windows docked in the bottom-right corner beside the Firefly Wallet drawer:
 * the wallet's container, a 385px section with the wallet-style 56px title bar at the column the
 * dock layout resolved, and — when minimized or out of columns — a 48px launcher button styled
 * like the wallet's floating button. The section is only hidden, never unmounted, so an embedded
 * iframe keeps its state while the launcher stands in for it.
 *
 * z-[39]: mounted outside the page's `relative z-10` wrapper (see `app/layout-body.tsx`), so this
 * paints above the closed wallet (z-30) and page chrome, below modals (z-40) and the open wallet
 * (z-50).
 */
export const DockPanel = memo(function DockPanel({
    placement,
    label,
    icon,
    title,
    actions,
    launcherContent,
    launcherBadge,
    onMinimize,
    onRestore,
    onClose,
    children,
}: DockPanelProps) {
    const column = placement.type === 'panel' ? placement.column : 0;

    return (
        // --dock-inset mirrors the wallet drawer's `right-4 lg:right-0`.
        <div className="pointer-events-none fixed bottom-0 left-1/2 z-[39] h-0 w-full max-w-[1265px] -translate-x-1/2 [--dock-inset:16px] max-md:hidden lg:[--dock-inset:0px]">
            <section
                aria-label={label}
                style={{ right: `calc(var(--dock-inset) + ${resolveDockColumnOffset(column)}px)` }}
                className={cn(
                    'pointer-events-auto absolute bottom-0 flex h-[min(600px,calc(100dvh-32px))] w-[385px] origin-bottom-right flex-col overflow-hidden rounded-xl border border-line bg-lightBottom text-main shadow-lg transition-[right] duration-300 dark:bg-darkBottom',
                    { hidden: placement.type !== 'panel' },
                )}
            >
                {/* Mirrors the Firefly Wallet drawer header: app title on the left, buttons on the right. */}
                <div className="flex h-14 shrink-0 items-center justify-between whitespace-nowrap border-b border-line bg-lightBottom px-5 dark:bg-darkBottom">
                    <div className="flex min-w-0 items-center text-medium font-medium">
                        {icon}
                        {title}
                    </div>
                    <div className="flex items-center gap-2">
                        {actions}
                        <IconButton
                            icon={ChevronDownIcon}
                            label={t`Minimize`}
                            size="md"
                            shape="circle"
                            className={TITLE_BUTTON_CLASS}
                            onClick={onMinimize}
                        />
                        <IconButton
                            icon={CloseIcon}
                            label={t`Close`}
                            size="md"
                            shape="circle"
                            className={TITLE_BUTTON_CLASS}
                            onClick={onClose}
                        />
                    </div>
                </div>

                {children}
            </section>

            {placement.type === 'launcher' ? (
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
                            type="button"
                            aria-label={label}
                            className="flex size-12 items-center justify-center overflow-hidden rounded-2xl bg-lightBg text-main shadow-lg"
                            onClick={onRestore}
                        >
                            {launcherContent}
                        </button>
                    </Tooltip>
                    {launcherBadge ? (
                        <span className="pointer-events-none absolute -right-1 -top-1 flex">{launcherBadge}</span>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
});
