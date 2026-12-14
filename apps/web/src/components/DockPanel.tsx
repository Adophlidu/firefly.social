'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { SubtractIcon } from '@dimensiondev/icons/SubtractIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { memo, type ReactNode, useEffect, useRef, useState } from 'react';

import {
    DOCK_EDGE_MARGIN,
    DOCK_PANEL_BOTTOM_OFFSET,
    type DockPanelId,
    type DockPlacement,
} from '#/helpers/resolveDockLayout.js';
import { DOCK_MOTION_MS, resolveDockWindowMotion } from '#/helpers/resolveDockMotion.js';
import { useSettledOpen } from '#/hooks/useDockLayout.js';
import { useHasPainted } from '#/hooks/useHasPainted.js';
import { useDockStore } from '#/store/useDockStore.js';

interface DockPanelProps {
    /** Identifier of this dock module, used for focus tracking and keyboard handoff. */
    panelId: DockPanelId;
    /** From `useDockPlacement`: expanded coordinates above the Dock, minimized, or hidden. */
    placement: DockPlacement;
    /** Accessible name of the window region. */
    label: string;
    /** Expanded title bar: icon and app title, on the left. */
    icon: ReactNode;
    title: ReactNode;
    /** Extra expanded title-bar buttons, placed before Minimize (and Close). */
    actions?: ReactNode;
    onMinimize: () => void;
    /** The window finished expanding. */
    onShown?: () => void;
    /** Close button in the title bar; omitted when the persistent Dock icon stands in for it. */
    onClose?: () => void;
    /** The embedded app; stays mounted while minimized so iframe state is preserved. */
    children: ReactNode;
}

/**
 * Shared desktop chrome for mini-panels floating above the unified Floating Dock capsule:
 * a 385px window with a 56px title bar, positioned via viewport coordinates resolved by
 * `resolveDockLayout`. Stays mounted while minimized so embedded iframes preserve state.
 */
export const DockPanel = memo(function DockPanel({
    panelId,
    placement,
    label,
    icon,
    title,
    actions,
    onMinimize,
    onShown,
    onClose,
    children,
}: DockPanelProps) {
    const isDragging = useDockStore.use.isDragging();

    // While collapsing, hold the last expanded position so the panel shrinks in place.
    const [lastCoords, setLastCoords] = useState<{ left: number; bottom: number }>(() =>
        placement.type === 'panel'
            ? { left: placement.left, bottom: placement.bottom }
            : { left: 0, bottom: DOCK_PANEL_BOTTOM_OFFSET },
    );
    if (placement.type === 'panel' && (placement.left !== lastCoords.left || placement.bottom !== lastCoords.bottom)) {
        setLastCoords({ left: placement.left, bottom: placement.bottom });
    }

    const left = placement.type === 'panel' ? placement.left : lastCoords.left;
    const bottom = placement.type === 'panel' ? placement.bottom : lastCoords.bottom;

    // Mounted already open: start collapsed for one frame so the expand transition plays.
    const hasPainted = useHasPainted();
    const isShown = placement.type === 'panel' && hasPainted;
    const motion = resolveDockWindowMotion(isShown);
    // Only animate horizontal column shifts while already open; opening snaps directly above the Dock.
    const isSettledOpen = useSettledOpen(isShown);
    const animatePosition = !isDragging && isSettledOpen;

    const sectionRef = useRef<HTMLElement>(null);
    const shouldFocusDockOnMinimizeRef = useRef(false);

    useEffect(() => {
        if (!shouldFocusDockOnMinimizeRef.current || placement.type === 'panel') return;
        shouldFocusDockOnMinimizeRef.current = false;
        document.querySelector<HTMLButtonElement>(`[data-dock-button="${panelId}"]`)?.focus();
    }, [panelId, placement.type]);

    const handleMinimize = () => {
        shouldFocusDockOnMinimizeRef.current = true;
        onMinimize();
    };

    const handleFocusPanel = () => {
        useDockStore.getState().focusPanel(panelId);
    };

    const panelMaxHeight = `min(600px, calc(100dvh - var(--mobile-bottom-bar-height, 0px) - ${bottom + DOCK_EDGE_MARGIN}px))`;

    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[39] h-0 max-md:hidden">
            <div
                style={{
                    bottom: `calc(var(--mobile-bottom-bar-height, 0px) + ${bottom}px)`,
                    height: panelMaxHeight,
                    transform: `translateX(${left}px)`,
                    transition: animatePosition
                        ? `transform ${DOCK_MOTION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                        : 'none',
                }}
                className="pointer-events-none absolute left-0 w-[385px]"
            >
                <section
                    ref={sectionRef}
                    data-dock-panel={panelId}
                    aria-label={label}
                    tabIndex={-1}
                    inert={!isShown}
                    onPointerDownCapture={handleFocusPanel}
                    onFocusCapture={handleFocusPanel}
                    onTransitionEnd={(event) => {
                        if (event.target !== event.currentTarget || event.propertyName !== 'transform') return;
                        if (isShown) onShown?.();
                    }}
                    style={motion.shell}
                    className={cn(
                        'pointer-events-auto absolute inset-0 flex origin-bottom flex-col overflow-hidden rounded-xl border border-line bg-lightBottom text-main shadow-lg outline-none dark:bg-darkBottom',
                        { 'pointer-events-none': !isShown },
                    )}
                >
                    <div className="flex h-14 shrink-0 items-center justify-between whitespace-nowrap border-b border-line bg-lightBottom px-5 dark:bg-darkBottom">
                        <div className="flex min-w-0 items-center text-medium font-medium">
                            {icon}
                            {title}
                        </div>
                        <div className="flex items-center gap-2">
                            {actions}
                            <IconButton
                                icon={SubtractIcon}
                                label={t`Minimize`}
                                size="md"
                                shape="circle"
                                onClick={handleMinimize}
                            />
                            {onClose ? (
                                <IconButton
                                    icon={CloseIcon}
                                    label={t`Close`}
                                    size="md"
                                    shape="circle"
                                    onClick={onClose}
                                />
                            ) : null}
                        </div>
                    </div>

                    <div
                        className={cn('flex min-h-0 flex-1 flex-col', { 'pointer-events-none': isDragging })}
                        style={motion.content}
                    >
                        {children}
                    </div>
                </section>
            </div>
        </div>
    );
});
