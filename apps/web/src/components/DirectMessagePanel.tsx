'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { ContactAvatar } from '@dimensiondev/ui/ContactAvatar';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { resolveInitials } from '@dimensiondev/utils/resolveInitials';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useRef } from 'react';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import { createDmPanelVisibilityMessage, resolveDmPanelIframeSrc } from '#/helpers/dmIframe.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';

interface DirectMessagePanelProps {
    openRequestId: number;
    target: DirectMessagePanelTarget;
    /** Covered by the wallet drawer: kept mounted but not shown, and the DM app is told so. */
    isHidden: boolean;
    isMinimized: boolean;
    onMinimizedChange: (isMinimized: boolean) => void;
    onClose: () => void;
}

/**
 * Floating DM window: host-side chrome (position, size, minimize/close) around the standalone
 * DM app, embedded same-origin through the `/dm-iframe` rewrite.
 *
 * The peer's avatar and name live inside the iframe's own thread header, so the expanded chrome
 * is the same app-title bar as the Firefly Wallet drawer with a collapse arrow — and shows the
 * identity (plus Close) in the minimized bar, which is all that is left of the window then.
 * Minimizing collapses the frame's height rather than unmounting the iframe: an unmount would
 * drop the loaded conversation and reload the whole app on restore. The app is told about that
 * instead, since a collapsed frame still renders and would otherwise keep marking the
 * conversation read behind the user's back. Being covered by the wallet drawer (`isHidden`) works
 * the same way: hidden, still mounted, and reported to the app as not visible.
 */
export const DirectMessagePanel = memo(function DirectMessagePanel({
    openRequestId,
    target,
    isHidden,
    isMinimized,
    onMinimizedChange,
    onClose,
}: DirectMessagePanelProps) {
    const frameRef = useRef<HTMLIFrameElement>(null);
    const bridgeFrameRef = useBridgeFrameRef('dm', frameRef);
    const src = resolveDmPanelIframeSrc(target.targetUserId);
    const panelTitle = target.name || target.handle;
    const isVisible = !isHidden && !isMinimized;

    const postVisibility = useCallback((visible: boolean) => {
        // Same-origin through the rewrite, so the frame's own origin is this one.
        frameRef.current?.contentWindow?.postMessage(createDmPanelVisibilityMessage(visible), window.location.origin);
    }, []);

    useEffect(() => {
        postVisibility(isVisible);
    }, [isVisible, openRequestId, postVisibility]);

    return (
        <div className="pointer-events-none fixed bottom-0 left-1/2 z-50 h-0 w-full max-w-[1265px] -translate-x-1/2 max-md:hidden">
            <section
                aria-label={t`Conversation with ${panelTitle}`}
                className={cn(
                    'pointer-events-auto absolute right-4 flex w-[385px] origin-bottom-right flex-col overflow-hidden rounded-xl border border-line bg-lightBottom text-main shadow-lg transition-[height,bottom] duration-300 dark:bg-darkBottom lg:right-0',
                    {
                        hidden: isHidden,
                        'bottom-16 h-[60px]': isMinimized,
                        'bottom-0 h-[min(600px,calc(100dvh-32px))]': !isMinimized,
                    },
                )}
            >
                {isMinimized ? (
                    // Same inset and button treatment as the expanded header's collapse arrow below.
                    <div className="flex h-[60px] shrink-0 items-center gap-3 bg-lightBg px-5">
                        <button
                            type="button"
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                            onClick={() => onMinimizedChange(false)}
                        >
                            <ContactAvatar
                                name={panelTitle}
                                initials={resolveInitials(panelTitle)}
                                avatarUrl={target.avatarUrl}
                                size="sm"
                            />
                            <span className="min-w-0 flex-1 truncate text-sm font-bold">{panelTitle}</span>
                        </button>
                        <IconButton
                            icon={CloseIcon}
                            label={t`Close`}
                            size="md"
                            shape="circle"
                            className="border border-secondaryLine bg-bg"
                            onClick={onClose}
                        />
                    </div>
                ) : (
                    // Mirrors the Firefly Wallet drawer header: app title on the left, collapse arrow on the right.
                    <div className="flex h-14 shrink-0 items-center justify-between whitespace-nowrap border-b border-line bg-lightBottom px-5 dark:bg-darkBottom">
                        <div className="flex items-center text-medium font-medium">
                            <MailIcon width={20} height={20} className="mr-2" />
                            <Trans>Firefly Message</Trans>
                        </div>
                        <IconButton
                            icon={ChevronDownIcon}
                            label={t`Minimize`}
                            size="md"
                            shape="circle"
                            className="border border-secondaryLine bg-bg"
                            onClick={() => onMinimizedChange(true)}
                        />
                    </div>
                )}

                {/* Frame titles name the embedded app, matching DmEmbed's "Firefly Messages". */}
                <iframe
                    key={src}
                    ref={bridgeFrameRef}
                    title="Firefly Messages"
                    src={src}
                    tabIndex={isVisible ? 0 : -1}
                    className="min-h-0 w-full flex-1 border-0"
                    onLoad={() => postVisibility(isVisible)}
                />
            </section>
        </div>
    );
});
