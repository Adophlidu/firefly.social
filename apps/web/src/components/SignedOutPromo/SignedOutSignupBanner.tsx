'use client';

import { ValuePropBanner } from '@dimensiondev/ui/signed-out/ValuePropBanner';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { buildDownloadAppLink } from '#/helpers/downloadAppLink.js';
import type { SignedOutPromoPage } from '#/helpers/resolveSignedOutPromo.js';
import { buildSignupPath } from '#/helpers/signupNextPath.js';
import { useIsSignedIn } from '#/hooks/useIsSignedIn.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';
import {
    captureSignupBannerClickEvent,
    captureSignupBannerExposeEvent,
} from '#/providers/telemetry/captureSignupBannerEvent.js';

/** How far the visitor scrolls before the banner slides in. Once shown it stays, even back at the top. */
const REVEAL_AFTER_PX = 400;

/**
 * Pages whose banner has shown in this visit. The banner mounts again when the visitor comes back to
 * such a page, and its pad must be there before the browser restores the scroll position.
 */
const revealedPromoKeys = new Set<string>();

interface SignedOutSignupBannerProps {
    page: SignedOutPromoPage;
    /** `SignedOutPromo.key` of the page. */
    promoKey: string;
    /** The source segment of a profile or post URL, for telemetry. */
    source?: string;
}

/**
 * Value prop + CTA pinned to the bottom of the content column for signed-out visitors
 * (#11603). "Connect to Firefly" opens /signup with this page as `?next=`, so the flow
 * brings the visitor back here when it is done. It stays hidden until the visitor has scrolled
 * REVEAL_AFTER_PX into the page, then animates in and stays for the rest of the visit.
 */
export const SignedOutSignupBanner = memo(function SignedOutSignupBanner({
    page,
    promoKey,
    source,
}: SignedOutSignupBannerProps) {
    const state = useSignedInSlotState(useIsSignedIn());
    const dockRef = useRef<HTMLDivElement>(null);
    const exposedRef = useRef(false);
    // Empty until the first page shows its banner, so the hydration render still starts hidden.
    const [revealed, setRevealed] = useState(() => revealedPromoKeys.has(promoKey));
    const { scrollY } = useScroll();

    // `change` only fires on movement, so also read the position a restored scroll starts at.
    useEffect(() => {
        if (scrollY.get() > REVEAL_AFTER_PX) setRevealed(true);
    }, [scrollY]);
    useMotionValueEvent(scrollY, 'change', (value) => {
        if (value > REVEAL_AFTER_PX) setRevealed(true);
    });

    useEffect(() => {
        if (revealed) revealedPromoKeys.add(promoKey);
    }, [revealed, promoKey]);

    // Count an impression the first time the banner is actually shown, not on mount.
    useEffect(() => {
        if (state !== 'signed-out' || !revealed || exposedRef.current) return;
        exposedRef.current = true;
        captureSignupBannerExposeEvent('signup', page, source);
    }, [state, revealed, page, source]);

    // The dock is pulled out of flow, so the column keeps a matching pad once it shows. Otherwise
    // the last posts sit under it and can never scroll clear. No pad while hidden: short pages
    // would get empty scroll (#12578 L9).
    useLayoutEffect(() => {
        const dock = dockRef.current;
        const column = dock?.closest('main');
        if (!dock || !column || !revealed) return;

        const reserve = () => {
            column.style.paddingBottom = dock.offsetHeight ? `${dock.offsetHeight}px` : '';
        };
        reserve();
        const observer = new ResizeObserver(reserve);
        observer.observe(dock);
        return () => {
            observer.disconnect();
            column.style.paddingBottom = '';
        };
    }, [state, revealed]);

    if (state === 'signed-in') return null;

    const onConnect = () => {
        captureSignupBannerClickEvent('signup', page, source);
        location.href = buildSignupPath(`${stripLocalePathname(location.pathname)}${location.search}`);
    };

    // Mobile has no QR card, so the dock itself offers the download — carrying this page,
    // e.g. the profile the visitor was looking at, as the deep link (#11603).
    const onGetApp = () => {
        captureSignupBannerClickEvent('download', page, source);
        location.href = buildDownloadAppLink(`${stripLocalePathname(location.pathname)}${location.search}`);
    };

    return (
        // A zero-height sticky at the top of the column. The dock hangs off it, so it stays at the
        // bottom of this column — not the sidebars — for the whole page. z-[36] clears the
        // profile card (z-30) and stays under the sticky profile nav (z-navbar). While the session
        // is unknown, globals.css hides it for visitors whose session hint says signed in.
        <div
            className="pointer-events-none sticky top-0 z-[36] h-0 w-full"
            data-signed-out-only={state === 'pending' ? '' : undefined}
        >
            {/* overflow-hidden clips the banner while it sits translated below the viewport */}
            <div className="absolute inset-x-0 top-0 flex h-dvh flex-col justify-end overflow-hidden">
                <div ref={dockRef}>
                    <ValuePropBanner visible={revealed} onConnect={onConnect} onGetApp={onGetApp} />
                </div>
            </div>
        </div>
    );
});
