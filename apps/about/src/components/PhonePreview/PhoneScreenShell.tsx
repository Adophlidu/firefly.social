'use client';

import { type ReactNode, useEffect, useRef } from 'react';

import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { BottomNav } from '#/components/PhonePreview/ui/BottomNav.js';
import { StatusBar } from '#/components/PhonePreview/ui/StatusBar.js';
import { SubTabBar } from '#/components/PhonePreview/ui/SubTabBar.js';
import { Toast } from '#/components/PhonePreview/ui/Toast.js';
import { TopNav } from '#/components/PhonePreview/ui/TopNav.js';
import { C } from '#/fixtures/phonePreview/shared.js';
import { Box, Flex } from '#/styled-system/jsx/index.js';

/**
 * Persistent app chrome shared by every screen (docs/FLOWS.md "Global App
 * Shell"). The active screen is passed as `children` and scrolls within the
 * content region; status bar, navs, and toast stay fixed.
 *
 * The Posts/Trades/Predictions sub-tab bar is a home-feed control, so it only
 * shows on the Home bottom tab.
 */
export function PhoneScreenShell({ children }: { children: ReactNode }) {
    const { state } = usePhoneApp();
    const showSubTabs = state.bottomTab === 'home';
    const scrollRef = useRef<HTMLDivElement>(null);

    // snap to top when leaving Swap or switching bottom tabs; Swap uses smooth scroll
    useEffect(() => {
        if (!scrollRef.current) return;
        if (state.subTab !== 'Swap') scrollRef.current.scrollTop = 0;
    }, [state.bottomTab, state.subTab, state.sharedPost]);

    useEffect(() => {
        if (!scrollRef.current || !state.swapScrollNonce) return;
        scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }, [state.swapScrollNonce]);

    return (
        <Flex direction="column" h="100%" w="100%" position="relative" style={{ background: C.bg, color: C.textMain }}>
            <StatusBar />
            <TopNav />
            {showSubTabs ? <SubTabBar /> : null}

            {/* scrollable content region */}
            <Box
                ref={scrollRef}
                flex="1"
                minH="0"
                overflowY="auto"
                data-demo="feed-scroll"
                style={{ scrollbarWidth: 'none' }}
                css={{ '&::-webkit-scrollbar': { display: 'none' } }}
            >
                {children}
            </Box>

            <BottomNav />
            <Toast />
        </Flex>
    );
}
