import { Box, Flex } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';
import { PRICE_ALERTS } from '#/fixtures/phonePreview/flowA.js';

import { Rise } from '#/components/PhonePreview/ui/Rise.js';

/** Flow A3 — Notifications tab: the price alerts as standalone rows. */
export function NotificationsScreen() {
    return (
        <Box style={{ padding: '8px 12px 24px' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: C.textMuted, padding: '6px 4px', display: 'block' }}>
                Price alerts
            </span>
            <Flex direction="column" gap="10px" mt="6px">
                {PRICE_ALERTS.map((alert, i) => (
                    <Rise key={alert.asset} index={i}>
                        <Flex
                            align="center"
                            gap="12px"
                            style={{
                                background: C.surface,
                                border: `1px solid ${C.hairline}`,
                                borderRadius: 14,
                                padding: 12,
                            }}
                        >
                            <img src="/about/firefly-mark.svg" alt="" width={32} height={32} />
                            <Box flex="1" minW="0">
                                <Flex align="center" gap="6px">
                                    <span style={{ fontSize: 13.5, fontWeight: 700, color: C.textMain }}>
                                        {alert.title}
                                    </span>
                                    <span style={{ fontSize: 11, color: C.textFaint, marginLeft: 'auto' }}>
                                        {alert.time}
                                    </span>
                                </Flex>
                                <span style={{ fontSize: 12, color: C.textMuted }}>
                                    Increased by{' '}
                                    <span style={{ color: C.green, fontWeight: 700 }}>{alert.changePercent}%</span> in
                                    24H · high {alert.highPrice.toLocaleString()} {alert.currency}
                                </span>
                            </Box>
                        </Flex>
                    </Rise>
                ))}
            </Flex>
        </Box>
    );
}
