'use client';

import { Trans, useLingui } from '@lingui/react/macro';
import { type KeyboardEvent, memo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface RipAnimationOverlayProps {
    videoUrl: string;
    /** The pull result is in; the Skip button shows and Escape skips. */
    canSkip: boolean;
    onSkip: () => void;
    onEnded: () => void;
}

function restoreFocus(previous: HTMLElement | null) {
    const disabled = previous instanceof HTMLButtonElement && previous.disabled;
    if (previous?.isConnected && !disabled) {
        previous.focus();
        return;
    }
    // The pack title (`PackRipPanel`) takes focus when the rip button cannot.
    document.querySelector<HTMLElement>('[data-rip-focus-fallback]')?.focus();
}

/**
 * Full-screen rip animation played while the pull streams. Sits above the wallet panel (z-50) and
 * below the confetti canvas, and locks the page scroll while open. The video is muted because
 * browsers block unmuted autoplay.
 */
export const RipAnimationOverlay = memo(function RipAnimationOverlay({
    videoUrl,
    canSkip,
    onSkip,
    onEnded,
}: RipAnimationOverlayProps) {
    const { t } = useLingui();
    const containerRef = useRef<HTMLDivElement>(null);
    const skipRef = useRef<HTMLButtonElement>(null);

    // Lock the page behind the overlay, take focus on open and hand it back on close: to the rip
    // button when it can take focus again, otherwise to the pack title.
    useEffect(() => {
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        containerRef.current?.focus();

        return () => {
            document.body.style.overflow = previousOverflow;
            restoreFocus(previous);
        };
    }, []);

    useEffect(() => {
        if (canSkip) skipRef.current?.focus();
    }, [canSkip]);

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            if (canSkip) onSkip();
            return;
        }
        // Trap focus: the Skip button is the only focusable element.
        if (event.key === 'Tab') {
            event.preventDefault();
            (skipRef.current ?? containerRef.current)?.focus();
        }
    };

    return createPortal(
        <div
            ref={containerRef}
            role="dialog"
            aria-modal="true"
            aria-label={t`Opening the pack`}
            tabIndex={-1}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black outline-none"
            onKeyDown={onKeyDown}
        >
            <video
                src={videoUrl}
                className="size-full object-contain"
                autoPlay
                muted
                playsInline
                preload="auto"
                aria-hidden
                onEnded={onEnded}
                onError={onEnded}
            />
            {canSkip ? (
                <button
                    ref={skipRef}
                    type="button"
                    className="absolute bottom-6 right-6 flex h-[52px] w-[100px] items-center justify-center rounded-full bg-white/20 text-base font-medium leading-6 text-white ring-1 ring-white/40 backdrop-blur-md transition-colors hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:bottom-10 md:right-10"
                    onClick={onSkip}
                >
                    <Trans>Skip</Trans>
                </button>
            ) : (
                <p
                    className="absolute inset-x-0 bottom-8 text-center text-sm font-medium text-white/80 md:bottom-12"
                    aria-live="polite"
                >
                    {/* No per-card count: the session resolves every draw of a multi-pull at once. */}
                    <Trans>Opening the pack...</Trans>
                </p>
            )}
        </div>,
        document.body,
    );
});
