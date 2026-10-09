import { Flex } from '#/styled-system/jsx/index.js';

import { FLOW_B } from '#/fixtures/phonePreview/flowB.js';

import { tradeBuyDemo } from '#/components/PhonePreview/demo/targets.js';
import { Rise } from '#/components/PhonePreview/ui/Rise.js';
import { TradeCard } from '#/components/PhonePreview/ui/TradeCard.js';

/** Flow B1 — Trades feed: swap activity from followed users. */
export function TradesScreen() {
    return (
        <Flex direction="column" gap="14px" style={{ padding: '0 12px 24px' }}>
            {FLOW_B.trades.map((trade, i) => (
                <Rise key={trade.id} index={i}>
                    <TradeCard trade={trade} buyDemo={tradeBuyDemo(i)} />
                </Rise>
            ))}
        </Flex>
    );
}
