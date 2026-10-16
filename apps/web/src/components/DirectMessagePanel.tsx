'use client';

import { useRouter } from '@bprogress/next';
import { PageRoute } from '@dimensiondev/enums';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { SubtractSquareIcon } from '@dimensiondev/icons/SubtractSquareIcon';
import { ContactAvatar } from '@dimensiondev/ui/ContactAvatar';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { classNames } from '@dimensiondev/utils/classNames';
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
    isMinimized: boolean;
    onMinimizedChange: (isMinimized: boolean) => void;
    onClose: () => void;
}

/**
 * Floating DM window: host-side chrome (position, size, minimize/close/expand) around the
 * standalone DM app, embedded same-origin through the `/dm-iframe` rewrite.
 *
 * The peer's avatar and name live inside the iframe's own thread header, so the chrome only
 * carries the window controls — and shows the identity in the minimized bar, which is all that
 * is left of the window then. Minimizing collapses the frame's height rather than unmounting the
 * iframe: an unmount would drop the loaded conversation and reload the whole app on restore. The
 * app is told about that instead, since a collapsed frame still renders and would otherwise keep
 * marking the conversation read behind the user's back.
 */
export const DirectMessagePanel = memo(function DirectMessagePanel({
    openRequestId,
    target,
    isMinimized,
    onMinimizedChange,
    onClose,
}: DirectMessagePanelProps) {
    const router = useRouter();
    const frameRef = useRef<HTMLIFrameElement>(null);
    const bridgeFrameRef = useBridgeFrameRef('dm', frameRef);
    const src = resolveDmPanelIframeSrc(target.targetUserId);
    const panelTitle = target.name || target.handle;

    const postVisibility = useCallback((visible: boolean) => {
        // Same-origin through the rewrite, so the frame's own origin is this one.
        frameRef.current?.contentWindow?.postMessage(createDmPanelVisibilityMessage(visible), window.location.origin);
    }, []);

    useEffect(() => {
        postVisibility(!isMinimized);
    }, [isMinimized, openRequestId, postVisibility]);

    return (
        <div className="pointer-events-none fixed bottom-0 left-1/2 z-50 h-0 w-full max-w-[1265px] -translate-x-1/2 max-md:hidden">
            <section
                aria-label={t`Conversation with ${panelTitle}`}
                className={classNames(
                    'pointer-events-auto absolute right-4 flex w-[385px] origin-bottom-right flex-col overflow-hidden rounded-xl border border-line bg-primaryBottom text-main shadow-lg transition-[height,bottom] duration-300 lg:right-0',
                    {
                        'bottom-16 h-[60px]': isMinimized,
                        'bottom-0 h-[min(600px,calc(100dvh-32px))]': !isMinimized,
                    },
                )}
            >
                <div
                    className={classNames('flex shrink-0 items-center gap-3 bg-lightBg px-4', {
                        'h-[60px]': isMinimized,
                        'h-10 justify-end border-b border-line px-2': !isMinimized,
                    })}
                >
                    {isMinimized ? (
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
                    ) : (
                        <>
                            <IconButton
                                size={18}
                                tooltip={<Trans>Open in Messages</Trans>}
                                aria-label={t`Open in Messages`}
                                className="size-8"
                                onClick={() => {
                                    onClose();
                                    router.push(`${PageRoute.Messages}?to=${encodeURIComponent(target.targetUserId)}`);
                                }}
                            >
                                <MailIcon width={18} height={18} />
                            </IconButton>
                            <IconButton
                                size={18}
                                tooltip={<Trans>Minimize</Trans>}
                                aria-label={t`Minimize`}
                                className="size-8"
                                onClick={() => onMinimizedChange(true)}
                            >
                                <SubtractSquareIcon width={18} height={18} />
                            </IconButton>
                        </>
                    )}
                    <IconButton
                        size={18}
                        tooltip={isMinimized ? undefined : <Trans>Close</Trans>}
                        aria-label={t`Close`}
                        className="size-8"
                        onClick={onClose}
                    >
                        <CloseIcon width={18} height={18} />
                    </IconButton>
                </div>

                {/* Frame titles name the embedded app, matching DmEmbed's "Firefly Messages". */}
                <iframe
                    key={src}
                    ref={bridgeFrameRef}
                    title="Firefly Messages"
                    src={src}
                    tabIndex={isMinimized ? -1 : 0}
                    className="min-h-0 w-full flex-1 border-0"
                    onLoad={() => postVisibility(!isMinimized)}
                />
            </section>
        </div>
    );
});
