import { useEffect, useRef, useState } from 'react';

import { C, type Overlay } from '#/fixtures/phonePreview/shared.js';

import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { BottomSheet } from '#/components/PhonePreview/overlays/BottomSheet.js';
import { BuySheet } from '#/components/PhonePreview/overlays/BuySheet.js';
import { ClaimConfirmOverlay } from '#/components/PhonePreview/overlays/ClaimConfirmOverlay.js';
import { OrderConfirmSheet } from '#/components/PhonePreview/overlays/OrderConfirmSheet.js';
import { PostDetailOverlay } from '#/components/PhonePreview/overlays/PostDetailOverlay.js';
import { ShareOverlay } from '#/components/PhonePreview/overlays/ShareOverlay.js';
import { ResultOverlay } from '#/components/PhonePreview/overlays/ResultOverlay.js';

/** Exit animation duration — must match the longest sheet exit in BottomSheet. */
const EXIT_MS = 280;

/**
 * Renders the active overlay (docs/FLOWS.md overlays). Keeps the current
 * overlay mounted through its exit animation whether it's closing to null or
 * being replaced (e.g. buy confirmation → result), then swaps to the next.
 */
export function OverlayHost() {
    const { state } = usePhoneApp();
    const [rendered, setRendered] = useState<Overlay>(state.overlay);
    const [exiting, setExiting] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    // Always read the latest target inside the exit timeout (avoids stale closes
    // if the overlay changes again mid-animation).
    const targetRef = useRef(state.overlay);
    targetRef.current = state.overlay;
    const exitingRef = useRef(exiting);
    exitingRef.current = exiting;

    useEffect(() => {
        if (state.overlay === rendered) {
            // Target bounced back to the on-screen overlay mid-exit (A→B→A) —
            // cancel the pending unmount so it doesn't slide away.
            if (exitingRef.current) {
                clearTimeout(timer.current);
                setExiting(false);
            }
            return;
        }

        clearTimeout(timer.current);

        // Nothing on screen → mount the new overlay immediately.
        if (!rendered && state.overlay) {
            setRendered(state.overlay);
            setExiting(false);
            return;
        }

        // Closing or swapping: play exit on the current overlay, then show the
        // latest target (next overlay or null).
        if (rendered) {
            setExiting(true);
            timer.current = setTimeout(() => {
                setRendered(targetRef.current);
                setExiting(false);
            }, EXIT_MS);
        }

        return () => clearTimeout(timer.current);
    }, [state.overlay, rendered]);

    switch (rendered) {
        case 'compose':
            return <ShareOverlay exiting={exiting} />;
        case 'claimResult':
            return <ResultOverlay kind="claim" exiting={exiting} />;
        case 'orderConfirm':
            return <OrderConfirmSheet exiting={exiting} />;
        case 'buySheet':
            return <BuySheet exiting={exiting} />;
        case 'swapResult':
            return <ResultOverlay kind="swap" exiting={exiting} />;
        case 'orderResult':
            return <ResultOverlay kind="order" exiting={exiting} />;
        case 'claimConfirm':
            return <ClaimConfirmOverlay exiting={exiting} />;
        case 'postDetail':
            return <PostDetailOverlay exiting={exiting} />;
        case null:
        case undefined:
            return null;
        // Compose (D), lucky drop (E), etc. — placeholder until built.
        default:
            return (
                <BottomSheet title="Coming soon" exiting={exiting}>
                    <span style={{ fontSize: 13.5, color: C.textMuted, lineHeight: 1.4, display: 'block' }}>
                        This overlay isn&apos;t wired up yet. The Predictions order flow is live — tap Buy&nbsp;Yes on a
                        market.
                    </span>
                </BottomSheet>
            );
    }
}
