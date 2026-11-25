'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { memo, type ReactNode, useEffect, useRef, useState } from 'react';

import { DockContainer, DockLauncher } from '#/components/DockLauncher.js';
import {
    type DockLauncherPlacement,
    type DockPlacement,
    isSameLauncherPlacement,
    resolveDockColumnOffset,
} from '#/helpers/resolveDockLayout.js';
import { DOCK_MOTION_MS, resolveDockWindowMotion } from '#/helpers/resolveDockMotion.js';
import { useHasPainted } from '#/hooks/useHasPainted.js';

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
    /** The window finished expanding. */
    onShown?: () => void;
    /**
     * Where the launcher stood before the window was first opened, so the window grows out of it;
     * without it the window slides up from the bottom edge the first time.
     */
    initialLauncherPlacement?: DockLauncherPlacement | null;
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
    onShown,
    initialLauncherPlacement,
    onClose,
    children,
}: DockPanelProps) {
    // Minimized or hidden, the window leaves from where it last stood, not from column 0.
    const [lastColumn, setLastColumn] = useState(placement.type === 'panel' ? placement.column : 0);
    if (placement.type === 'panel' && placement.column !== lastColumn) setLastColumn(placement.column);
    const column = placement.type === 'panel' ? placement.column : lastColumn;
    const panelOffset = resolveDockColumnOffset(column);
    // Mounted already open (the first open): start collapsed for one frame so it expands.
    const hasPainted = useHasPainted();
    const isShown = placement.type === 'panel' && hasPainted;
    // The launcher stays mounted while the window is expanded, at its last place in the stack: the
    // window grows out of it and collapses back into it.
    const [lastLauncherPlacement, setLastLauncherPlacement] = useState(initialLauncherPlacement ?? null);
    if (placement.type === 'launcher' && !isSameLauncherPlacement(placement, lastLauncherPlacement)) {
        setLastLauncherPlacement(placement);
    }
    const launcherPlacement = placement.type === 'launcher' ? placement : lastLauncherPlacement;
    // Where the window goes while not shown: into its launcher once it has been one (or was opened
    // from one), below the bottom edge when the layout hid it while expanded. A window already
    // collapsed into its launcher stays there when the layout then hides it too, so it never flies
    // across the page while invisible.
    const [collapse, setCollapse] = useState<'launcher' | 'slide'>(
        placement.type === 'launcher' || initialLauncherPlacement ? 'launcher' : 'slide',
    );
    const [previousType, setPreviousType] = useState(placement.type);
    // A window hidden below the edge that becomes a launcher (the layout gained a column while the
    // wallet covered it) has no path worth showing: it moves straight into its launcher, unseen,
    // instead of rising opaque from the bottom edge on its way there.
    const [isJumping, setIsJumping] = useState(false);
    if (placement.type !== previousType) {
        setPreviousType(placement.type);
        if (placement.type === 'launcher') {
            if (previousType === 'hidden' && collapse === 'slide') setIsJumping(true);
            setCollapse('launcher');
        } else if (placement.type === 'hidden' && previousType === 'panel') setCollapse('slide');
    }
    // Back to animated once the jump has been painted (two frames, as in `useHasPainted`).
    useEffect(() => {
        if (!isJumping) return;
        let frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => setIsJumping(false));
        });
        return () => cancelAnimationFrame(frame);
    }, [isJumping]);
    const motion = resolveDockWindowMotion(
        isShown,
        collapse === 'launcher' && launcherPlacement
            ? { type: 'launcher', panelOffset, right: launcherPlacement.right, bottom: launcherPlacement.bottom }
            : { type: 'slide' },
    );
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
            {/* The window's column, moved by transform like the launchers. */}
            <div
                style={{
                    transform: `translateX(${-panelOffset}px)`,
                    transition: `transform ${DOCK_MOTION_MS}ms ease`,
                }}
                className="pointer-events-none absolute bottom-0 right-[var(--dock-inset)] h-[min(600px,calc(100dvh-32px))] w-[385px]"
            >
                <section
                    ref={sectionRef}
                    aria-label={label}
                    // Focus target on restore; not in the tab order itself.
                    tabIndex={-1}
                    // Hidden: out of the tab order and hit testing while it stays painted for the
                    // slide-out, like the wallet drawer (whose frame takes tabIndex -1 instead).
                    inert={!isShown}
                    onTransitionEnd={(event) => {
                        // The section's own motion, not a transition bubbling up from inside it.
                        if (event.target !== event.currentTarget || event.propertyName !== 'transform') return;
                        if (isShown) onShown?.();
                    }}
                    // Collapses into its launcher and expands out of it: see `resolveDockMotion`.
                    style={isJumping ? { ...motion.shell, transition: 'none' } : motion.shell}
                    className={cn(
                        'pointer-events-auto absolute inset-0 flex origin-bottom-right flex-col overflow-hidden rounded-xl border border-line bg-lightBottom text-main shadow-lg outline-none dark:bg-darkBottom',
                        { 'pointer-events-none': !isShown },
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

                    <div className="flex min-h-0 flex-1 flex-col" style={motion.content}>
                        {children}
                    </div>
                </section>
            </div>

            {launcherPlacement ? (
                <DockLauncher
                    placement={launcherPlacement}
                    label={label}
                    badge={launcherBadge}
                    buttonRef={launcherRef}
                    isActive={placement.type === 'launcher'}
                    // Mounted beside the expanding window: it stands in for the launcher just
                    // clicked (see `initialLauncherPlacement`) and hands over to the window.
                    initiallyShown={placement.type === 'panel'}
                    onClick={handleRestore}
                >
                    {launcherContent}
                </DockLauncher>
            ) : null}
        </DockContainer>
    );
});
