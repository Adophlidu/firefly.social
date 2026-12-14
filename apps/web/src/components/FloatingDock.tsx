'use client';

import { ChatIcon } from '@dimensiondev/icons/ChatIcon';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { ContactAvatar } from '@dimensiondev/ui/ContactAvatar';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { resolveInitials } from '@dimensiondev/utils/resolveInitials';
import { t } from '@lingui/core/macro';
import { memo, type ReactNode, useLayoutEffect, useRef } from 'react';

import styles from '#/components/FloatingDock.module.css';
import { DOCK_BOTTOM_OFFSET, DOCK_EDGE_MARGIN, type DockPanelId } from '#/helpers/resolveDockLayout.js';
import { useDockDrag } from '#/hooks/useDockDrag.js';
import { useHasPainted } from '#/hooks/useHasPainted.js';
import { type DockChatBadge, type DockDmChip, useDockStore } from '#/store/useDockStore.js';

export interface FloatingDockProps {
    viewportWidth: number;
    sidebarRight: number;
    attachedRightWidth?: number;
    showWallet: boolean;
    showChat: boolean;
    showGroupChat: boolean;
    dmChip: DockDmChip | null;
    expandedIds: readonly DockPanelId[];
    chatBadge: DockChatBadge;
    onToggleWallet: () => void;
    onToggleChat: () => void;
    onChatIntent?: () => void;
    onToggleGroupChat: () => void;
    onToggleDm: () => void;
}

interface DockItemButtonProps {
    id: DockPanelId;
    label: string;
    isExpanded: boolean;
    isDragging: boolean;
    badge?: ReactNode;
    onClick: () => void;
    onIntent?: () => void;
    children: ReactNode;
}

const TOOLTIP_POPPER_OPTIONS = {
    modifiers: [{ name: 'preventOverflow', options: { padding: 12 } }],
};

const DockItemButton = memo(function DockItemButton({
    id,
    label,
    isExpanded,
    isDragging,
    badge,
    onClick,
    onIntent,
    children,
}: DockItemButtonProps) {
    return (
        <Tooltip content={label} disabled={isDragging} placement="top" popperOptions={TOOLTIP_POPPER_OPTIONS}>
            <button
                type="button"
                data-dock-button={id}
                aria-label={label}
                aria-pressed={isExpanded}
                className={cn(styles.item, isExpanded ? styles.itemActive : undefined)}
                onClick={onClick}
                onPointerEnter={onIntent}
                onFocus={onIntent}
            >
                {children}
                {isExpanded ? <span aria-hidden className={styles.activeDot} /> : null}
                {badge ? <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex">{badge}</span> : null}
            </button>
        </Tooltip>
    );
});

/**
 * Unified bottom-pinned glassmorphism Floating Dock capsule hosting FF Wallet, Firefly AI,
 * optional Group Chat, and any active 1:1 DM chip. Supports horizontal-only dragging constrained
 * to the viewport excluding the left navigation sidebar.
 */
export const FloatingDock = memo(function FloatingDock({
    viewportWidth,
    sidebarRight,
    attachedRightWidth = 0,
    showWallet,
    showChat,
    showGroupChat,
    dmChip,
    expandedIds,
    chatBadge,
    onToggleWallet,
    onToggleChat,
    onChatIntent,
    onToggleGroupChat,
    onToggleDm,
}: FloatingDockProps) {
    const capsuleRef = useRef<HTMLDivElement>(null);
    const dockWidth = useDockStore.use.dockWidth();
    const setDockWidth = useDockStore.use.setDockWidth();
    const hasPainted = useHasPainted();

    const hasPrimarySlot = showWallet || showChat || showGroupChat;
    const hasAnySlot = hasPrimarySlot || dmChip !== null;
    const isRendered = hasAnySlot && viewportWidth > 0;

    useLayoutEffect(() => {
        const element = capsuleRef.current;
        if (!element || !isRendered) {
            setDockWidth(0);
            return;
        }

        const measure = () => {
            const width = Math.round(element.getBoundingClientRect().width);
            if (width > 0) setDockWidth(width);
        };

        measure();
        if (typeof ResizeObserver === 'undefined') return;

        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [dmChip, isRendered, setDockWidth, showChat, showGroupChat, showWallet]);

    const { left, isDragging, dragHandlers, handleKeyDown } = useDockDrag({
        viewportWidth,
        sidebarRight,
        dockWidth,
        attachedRightWidth,
    });

    if (!isRendered) return null;

    const isMeasured = dockWidth > 0;
    const chatBadgeNode = chatBadge.isStreaming ? (
        <span
            role="status"
            aria-label={t`Replying…`}
            className="flex rounded-full bg-lightBottom p-0.5 text-second shadow dark:bg-darkBottom"
        >
            <LoadingIcon size="sm" aria-hidden />
        </span>
    ) : chatBadge.hasUnreadReply ? (
        <span
            role="status"
            aria-label={t`New reply`}
            className="m-0.5 size-2.5 rounded-full bg-danger ring-2 ring-lightBottom dark:ring-darkBottom"
        />
    ) : null;

    return (
        <div
            className="pointer-events-none fixed inset-x-0 z-[39] h-0 max-md:hidden"
            style={{ bottom: `calc(var(--mobile-bottom-bar-height, 0px) + ${DOCK_BOTTOM_OFFSET}px)` }}
        >
            <div
                ref={capsuleRef}
                role="toolbar"
                aria-label={t`Quick dock`}
                aria-orientation="horizontal"
                data-floating-dock
                data-dragging={isDragging ? 'true' : 'false'}
                className={cn(styles.capsule, 'pointer-events-auto absolute bottom-0')}
                style={
                    isMeasured
                        ? {
                              left: 0,
                              transform: `translateX(${left}px)`,
                              transition:
                                  isDragging || !hasPainted ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }
                        : {
                              right: attachedRightWidth + DOCK_EDGE_MARGIN,
                          }
                }
                {...dragHandlers}
            >
                <span aria-hidden className={styles.glassBackdrop} />

                <Tooltip
                    content={t`Drag horizontally`}
                    disabled={isDragging}
                    placement="top"
                    popperOptions={TOOLTIP_POPPER_OPTIONS}
                >
                    <button
                        type="button"
                        data-dock-grip
                        aria-label={t`Drag dock horizontally`}
                        className={styles.grip}
                        onKeyDown={handleKeyDown}
                    >
                        <span aria-hidden className={styles.gripDots}>
                            <span className={styles.gripDot} />
                            <span className={styles.gripDot} />
                            <span className={styles.gripDot} />
                            <span className={styles.gripDot} />
                            <span className={styles.gripDot} />
                            <span className={styles.gripDot} />
                        </span>
                    </button>
                </Tooltip>

                {showWallet ? (
                    <DockItemButton
                        id="wallet"
                        label={t`Firefly Wallet`}
                        isExpanded={expandedIds.includes('wallet')}
                        isDragging={isDragging}
                        onClick={onToggleWallet}
                    >
                        <WalletIcon variant="filled" width={21} height={21} className={styles.walletIcon} />
                    </DockItemButton>
                ) : null}

                {showChat ? (
                    <DockItemButton
                        id="chat"
                        label={t`Firefly AI`}
                        isExpanded={expandedIds.includes('chat')}
                        isDragging={isDragging}
                        badge={chatBadgeNode}
                        onClick={onToggleChat}
                        onIntent={onChatIntent}
                    >
                        <FireflyAiIcon width={22} height={22} className={styles.aiIcon} />
                    </DockItemButton>
                ) : null}

                {showGroupChat ? (
                    <DockItemButton
                        id="groupChat"
                        label={t`Group Chat`}
                        isExpanded={expandedIds.includes('groupChat')}
                        isDragging={isDragging}
                        onClick={onToggleGroupChat}
                    >
                        <ChatIcon variant="outline" width={22} height={22} className={styles.groupChatIcon} />
                    </DockItemButton>
                ) : null}

                {dmChip ? (
                    <>
                        {hasPrimarySlot ? <span aria-hidden className={styles.divider} /> : null}
                        <DockItemButton
                            id="dm"
                            label={dmChip.label}
                            isExpanded={expandedIds.includes('dm')}
                            isDragging={isDragging}
                            onClick={onToggleDm}
                        >
                            <ContactAvatar
                                name={dmChip.name}
                                initials={resolveInitials(dmChip.name)}
                                avatarUrl={dmChip.avatarUrl}
                                size="sm"
                            />
                        </DockItemButton>
                    </>
                ) : null}
            </div>
        </div>
    );
});
