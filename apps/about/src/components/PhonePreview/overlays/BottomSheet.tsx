import type { ReactNode } from 'react';

import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { C } from '#/fixtures/phonePreview/shared.js';
import { Box, Flex } from '#/styled-system/jsx/index.js';

/**
 * Shared bottom-sheet scaffold: dark backdrop + slide-up card. Reused by every
 * sheet overlay (Swap, Order, Lucky Drop config…). Tapping the backdrop closes.
 * Pass `exiting` to play the slide-down/fade-out on dismissal (OverlayHost keeps
 * the sheet mounted for the exit). `tall` makes it a near-full-height sheet with
 * an optional `headerRight` accessory (used by the swap/order sheets).
 */
export function BottomSheet({
    title,
    children,
    exiting = false,
    tall = false,
    headerRight,
}: {
    title: string;
    children: ReactNode;
    exiting?: boolean;
    tall?: boolean;
    headerRight?: ReactNode;
}) {
    const { dispatch } = usePhoneApp();
    return (
        <Box position="absolute" inset="0" style={{ zIndex: 50 }}>
            <Box
                position="absolute"
                inset="0"
                onClick={() => dispatch({ type: 'CLOSE_OVERLAY' })}
                animation={exiting ? 'ff-fade-out 0.24s ease both' : 'ff-fade-in 0.2s ease both'}
                style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(2px)' }}
            />
            <Flex
                direction="column"
                position="absolute"
                animation={
                    exiting
                        ? 'ff-sheet-down 0.26s cubic-bezier(0.4,0,1,1) both'
                        : 'ff-sheet-up 0.34s cubic-bezier(0.16,1,0.3,1) both'
                }
                style={{
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: tall ? '94%' : undefined,
                    background: C.surfaceSolid,
                    borderTopLeftRadius: 34,
                    borderTopRightRadius: 34,
                    padding: '10px 18px 18px',
                    borderTop: `1px solid ${C.hairline}`,
                }}
            >
                <Box
                    flexShrink="0"
                    style={{
                        width: 40,
                        height: 4,
                        borderRadius: 999,
                        background: C.surfaceRaised,
                        margin: '0 auto 12px',
                    }}
                />
                <Flex align="center" justify="center" position="relative" flexShrink="0" mb="14px">
                    <span style={{ fontSize: 17, fontWeight: 700, color: C.textMain }}>{title}</span>
                    {headerRight ? (
                        <Box position="absolute" style={{ right: 0, top: '50%', transform: 'translateY(-50%)' }}>
                            {headerRight}
                        </Box>
                    ) : null}
                </Flex>
                {/* content column; in tall mode it fills + the keypad/CTA sit at the bottom */}
                <Flex direction="column" flex={tall ? '1' : undefined} minH="0">
                    {children}
                </Flex>
            </Flex>
        </Box>
    );
}
