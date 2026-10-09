import { Box, Flex } from '#/styled-system/jsx/index.js';

import { C, STATUS_BAR } from '#/fixtures/phonePreview/shared.js';

import { BatteryIcon, SignalIcon, WifiIcon } from '#/components/PhonePreview/ui/icons.js';

/** Dynamic island pill — black with a faint ring + camera lens so it reads
 *  against the all-black app background (mirrors the frame SVG's island). */
function DynamicIsland() {
    return (
        <Box
            position="absolute"
            style={{
                top: 9,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 96,
                height: 28,
                borderRadius: 999,
                background: '#000',
                border: '1px solid rgba(255,255,255,0.07)',
                boxShadow: 'inset 0 0 0 0.5px rgba(0,0,0,0.9), 0 1px 2px rgba(0,0,0,0.8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                paddingRight: 10,
            }}
        >
            {/* camera lens */}
            <Box
                style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: 'radial-gradient(circle at 35% 30%, #2b2b40, #050507 70%)',
                    boxShadow: '0 0 0 1px rgba(255,255,255,0.05)',
                }}
            />
        </Box>
    );
}

/** iOS-style status bar with dynamic island. Static decoration — no live clock. */
export function StatusBar() {
    return (
        <Flex
            position="relative"
            align="center"
            justify="space-between"
            flexShrink="0"
            style={{ height: 44, padding: '0 22px', color: C.textMain }}
        >
            <span style={{ fontSize: 14, fontWeight: 600, letterSpacing: '0.02em', zIndex: 1 }}>{STATUS_BAR.time}</span>
            <DynamicIsland />
            <Flex align="center" gap="6px" style={{ zIndex: 1 }}>
                <SignalIcon size={17} />
                <WifiIcon size={16} />
                <BatteryIcon size={25} />
            </Flex>
        </Flex>
    );
}
