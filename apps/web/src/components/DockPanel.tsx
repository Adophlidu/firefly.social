'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { memo, type ReactNode, useEffect, useRef } from 'react';

import { DockContainer, DockLauncher } from '#/components/DockLauncher.js';
import { type DockPlacement, resolveDockColumnOffset } from '#/helpers/resolveDockLayout.js';

interface DockPanelProps {
    /** From `useDockPlacement`: a panel column, a launcher in the stack, or hidden. */
    placement: DockPlacement;
    /** Accessible name of the window region, and of its launcher (also its tooltip). */
    label: string;
    /** Expanded title bar: icon and app title, on the left. */
    icon: ReactNode;
    title: ReactNode;
    /** Extra expanded title-bar buttons, placed before Minimize (and Close). */
    actions?: ReactNode;
    /** Inside the round launcher button: an icon or avatar. */
    launcherContent: ReactNode;
    /** Small indicator pinned to the launcher's top-right corner (e.g. a streaming spinner). */
    launcherBadge?: ReactNode;
    onMinimize: () => void;
    /** The launcher was clicked: expand the window and bring it to the front. */
    onRestore: () => void;
    /** Close button in the title bar; a window without it (Firefly AI) has no Close. */
    onClose?: () => void;
    /** The embedded app; stays mounted while shown as a launcher or hidden. */
    children: ReactNode;
}

const TITLE_BUTTON_CLASS = 'border border-secondaryLine bg-bg';

/**
 * Shared chrome of the windows docked in the bottom-right corner beside the Firefly Wallet drawer:
 * the wallet's container, a 385px section with the wallet-style 56px title bar at the column the
 * dock layout resolved, and — when minimized or out of columns — a 48px launcher button styled
 * like the wallet's floating button. The section is only hidden, never unmounted, so an embedded
 * iframe keeps its state while the launcher stands in for it. Stacking: see `DockContainer`.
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
    const sectionRef = useRef<HTMLElement>(null);
    const launcherRef = useRef<HTMLButtonElement>(null);
    // Minimize hides the section holding the focused button, and restoring unmounts the focused
    // launcher; either would drop keyboard focus to <body>. Hand it to what takes their place.
    const focusTargetRef = useRef<'launcher' | 'panel' | null>(null);

    useEffect(() => {
        const target = focusTargetRef.current;
        if (!target) return;
        focusTargetRef.current = null;
        if (target === 'launcher' && placement.type === 'launcher') launcherRef.current?.focus();
        if (target === 'panel' && placement.type === 'panel') sectionRef.current?.focus();
    }, [placement.type]);

    const handleMinimize = () => {
        focusTargetRef.current = 'launcher';
        onMinimize();
    };
    const handleRestore = () => {
        focusTargetRef.current = 'panel';
        onRestore();
    };

    return (
        <DockContainer>
            <section
                ref={sectionRef}
                aria-label={label}
                // Focus target on restore; not in the tab order itself.
                tabIndex={-1}
                style={{ right: `calc(var(--dock-inset) + ${resolveDockColumnOffset(column)}px)` }}
                className={cn(
                    'pointer-events-auto absolute bottom-0 flex h-[min(600px,calc(100dvh-32px))] w-[385px] origin-bottom-right flex-col overflow-hidden rounded-xl border border-line bg-lightBottom text-main shadow-lg outline-none transition-[right] duration-300 dark:bg-darkBottom',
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
                            onClick={handleMinimize}
                        />
                        {onClose ? (
                            <IconButton
                                icon={CloseIcon}
                                label={t`Close`}
                                size="md"
                                shape="circle"
                                className={TITLE_BUTTON_CLASS}
                                onClick={onClose}
                            />
                        ) : null}
                    </div>
                </div>

                {children}
            </section>

            {placement.type === 'launcher' ? (
                <DockLauncher
                    placement={placement}
                    label={label}
                    badge={launcherBadge}
                    buttonRef={launcherRef}
                    onClick={handleRestore}
                >
                    {launcherContent}
                </DockLauncher>
            ) : null}
        </DockContainer>
    );
});
