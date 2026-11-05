'use client';

import type { ProfilePageSource } from '@dimensiondev/enums';
import { ValuePropBanner } from '@dimensiondev/ui/signed-out/ValuePropBanner';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { buildSignupPath } from '#/helpers/signupNextPath.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';
import {
    captureProfileSignupBannerClickEvent,
    captureProfileSignupBannerExposeEvent,
} from '#/providers/telemetry/captureProfileSignupBannerEvent.js';

/** How far the visitor scrolls before the banner slides in. Once shown it stays, even back at the top. */
const REVEAL_AFTER_PX = 400;

interface SignedOutProfileBannerProps {
    source: ProfilePageSource;
}

/**
 * Value prop + CTA pinned to the bottom of a profile's middle column for signed-out visitors
 * (#11603). "Connect to Firefly" opens /signup with this profile as `?next=`, so the flow
 * brings the visitor back here when it is done. It stays hidden until the visitor has scrolled
 * REVEAL_AFTER_PX into the page, then animates in and stays for the rest of the visit.
 */
export const SignedOutProfileBanner = memo(function SignedOutProfileBanner({ source }: SignedOutProfileBannerProps) {
    const isLogin = useIsLogin();
    const isLoginFirefly = useIsLoginFirefly();
    const state = useSignedInSlotState(isLogin || isLoginFirefly);
    const dockRef = useRef<HTMLDivElement>(null);
    const exposedRef = useRef(false);
    const [revealed, setRevealed] = useState(false);
    const { scrollY } = useScroll();

    // `change` only fires on movement, so also read the position a restored scroll starts at.
    useEffect(() => {
        if (scrollY.get() > REVEAL_AFTER_PX) setRevealed(true);
    }, [scrollY]);
    useMotionValueEvent(scrollY, 'change', (value) => {
        if (value > REVEAL_AFTER_PX) setRevealed(true);
    });

    // Count an impression the first time the banner is actually shown, not on mount.
    useEffect(() => {
        if (state !== 'signed-out' || !revealed || exposedRef.current) return;
        exposedRef.current = true;
        captureProfileSignupBannerExposeEvent('signup', source);
    }, [state, revealed, source]);

    // The dock is pulled out of flow, so the column keeps a matching pad. Otherwise the last posts
    // sit under it and can never scroll clear.
    useLayoutEffect(() => {
        const dock = dockRef.current;
        const column = dock?.closest('main');
        if (!dock || !column) return;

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
    }, [state]);

    if (state === 'signed-in') return null;

    const onConnect = () => {
        captureProfileSignupBannerClickEvent('signup', source);
        location.href = buildSignupPath(`${stripLocalePathname(location.pathname)}${location.search}`);
    };

    return (
        // A zero-height sticky at the top of the column. The dock hangs off it, so it stays at the
        // bottom of this column — not the sidebars — for the whole profile. z-[36] clears the
        // profile card (z-30) and stays under the sticky profile nav (z-navbar). While the session
        // is unknown, globals.css hides it for visitors whose session hint says signed in.
        <div
            className="pointer-events-none sticky top-0 z-[36] h-0 w-full"
            data-signed-out-only={state === 'pending' ? '' : undefined}
        >
            {/* overflow-hidden clips the banner while it sits translated below the viewport */}
            <div className="absolute inset-x-0 top-0 flex h-dvh flex-col justify-end overflow-hidden">
                <div ref={dockRef}>
                    <ValuePropBanner visible={revealed} onConnect={onConnect} />
                </div>
            </div>
        </div>
    );
});
