'use client';

import { useRef, useState } from 'react';

import { Box, styled } from '#/styled-system/jsx/index.js';

import { PHONE_FONT } from '#/fixtures/phonePreview/shared.js';

import { DemoController } from '#/components/PhonePreview/demo/DemoController.js';
import { OverlayHost } from '#/components/PhonePreview/overlays/OverlayHost.js';
import { PredictionDetailOverlay } from '#/components/PhonePreview/overlays/PredictionDetailOverlay.js';
import { PhoneScreenShell } from '#/components/PhonePreview/PhoneScreenShell.js';
import { DaoScreen } from '#/components/PhonePreview/screens/DaoScreen.js';
import { HomeFeedScreen } from '#/components/PhonePreview/screens/HomeFeedScreen.js';
import { LongPostScreen } from '#/components/PhonePreview/screens/LongPostScreen.js';
import { NotificationsScreen } from '#/components/PhonePreview/screens/NotificationsScreen.js';
import { PredictionsScreen } from '#/components/PhonePreview/screens/PredictionsScreen.js';
import { SearchScreen } from '#/components/PhonePreview/screens/SearchScreen.js';
import { TradesScreen } from '#/components/PhonePreview/screens/TradesScreen.js';
import { WalletScreen } from '#/components/PhonePreview/screens/WalletScreen.js';
import { PhoneAppProvider, usePhoneApp, type PhoneAppState } from '#/components/PhonePreview/state.js';

/** Routes the current nav state to a screen (docs/FLOWS.md "Flow J"). */
function ActiveScreen() {
    const { state } = usePhoneApp();

    // Bottom-nav tabs take priority over the home sub-tabs.
    switch (state.bottomTab) {
        case 'search':
            return <SearchScreen />;
        case 'wallet':
            return <WalletScreen />;
        case 'notifications':
            return <NotificationsScreen />;
        case 'predictions':
            return <PredictionsScreen />;
        case 'home':
        default:
            break;
    }

    // Home feed: route by sub-tab.
    switch (state.subTab) {
        case 'Predictions':
            return <PredictionsScreen />;
        case 'Swap':
            return <TradesScreen />;
        case 'Long Post':
            return <LongPostScreen />;
        case 'DAO':
            return <DaoScreen />;
        case 'Posts':
        default:
            return <HomeFeedScreen />;
    }
}

/**
 * Scripted, non-interactive phone app rendered inside the hero iPhone frame.
 * Boots into Flow C (Predictions / Following) — the first carousel slot from
 * docs/FLOWS.md. The swap/order sheets carry their own built-in keypad, so
 * there's no separate keyboard overlay or app-lift.
 */
export function PhoneApp({
    onReveal,
    autoPlay = true,
    initial,
    demoFlow,
    onDemoComplete,
    startMasked = false,
}: {
    onReveal?: (revealed: boolean) => void;
    autoPlay?: boolean;
    initial?: Partial<PhoneAppState>;
    demoFlow?: 'prediction' | 'swap';
    onDemoComplete?: (id: 'prediction' | 'swap') => void;
    /** When true, mount already "lights off" (flow-switch remount). Cold loads stay unmasked. */
    startMasked?: boolean;
}) {
    const rootRef = useRef<HTMLDivElement>(null);
    // Cold page loads stay unmasked so the phone isn't black while content boots.
    // Flow-switch remounts pass startMasked so the cut stays covered until DemoController
    // prepares the next scene and lifts the mask.
    const [masked, setMasked] = useState(startMasked);
    return (
        <styled.div
            ref={rootRef}
            className="phone-app"
            // This is a scripted, automatic demo, not a real app — it must not
            // react to visitor input (taps/keys shouldn't drive its own UI).
            style={{
                width: '100%',
                height: '100%',
                fontFamily: PHONE_FONT,
                position: 'relative',
                overflow: 'hidden',
                pointerEvents: 'none',
                userSelect: 'none',
            }}
        >
            <PhoneAppProvider initial={initial ?? { bottomTab: 'home', topTab: 'Discover', subTab: 'Posts' }}>
                <PhoneScreenShell>
                    <ActiveScreen />
                </PhoneScreenShell>
                <PredictionDetailOverlay />
                <OverlayHost />
                <DemoController
                    rootRef={rootRef}
                    onReveal={onReveal}
                    autoPlay={autoPlay}
                    demoFlow={demoFlow}
                    onDemoComplete={onDemoComplete}
                    setMasked={setMasked}
                    startMasked={startMasked}
                />
            </PhoneAppProvider>
            {/* "Lights off" mask: fades in to cover the screen (fully opaque, matching
                the orbit cards) and fades away once the demo signals the content
                underneath is ready. Must be opaque, not a glass tint — it exists to
                hide screen-switch cuts completely, not to preview them. */}
            <Box
                aria-hidden
                position="absolute"
                style={{
                    inset: 0,
                    zIndex: 70,
                    // A corner sheen sells "glass" on top of a fully opaque base.
                    background: [
                        'linear-gradient(135deg, rgba(255,255,255,0.09), rgba(255,255,255,0) 45%)',
                        'rgba(16,15,20,1)',
                    ].join(', '),
                    backdropFilter: 'blur(34px) saturate(160%)',
                    WebkitBackdropFilter: 'blur(34px) saturate(160%)',
                    pointerEvents: 'none',
                    opacity: masked ? 1 : 0,
                    transition: 'opacity 480ms ease',
                }}
            />
        </styled.div>
    );
}
