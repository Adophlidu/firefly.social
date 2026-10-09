import { Box, Flex } from '#/styled-system/jsx/index.js';

import { FLOW_C } from '#/fixtures/phonePreview/flowC.js';

import { DEMO_TARGET } from '#/components/PhonePreview/demo/targets.js';
import { PredictionCard } from '#/components/PhonePreview/ui/PredictionCard.js';
import { RewardBanner } from '#/components/PhonePreview/ui/RewardBanner.js';
import { Rise } from '#/components/PhonePreview/ui/Rise.js';

/** Flow C1 — Predictions feed: prediction cards (reward banner appears after an order). */
export function PredictionsScreen() {
    return (
        <Box>
            {/* RewardBanner self-gates on state.rewardBannerShown (enter/exit animated) */}
            <RewardBanner />
            <Flex direction="column" gap="14px" style={{ padding: '0 12px 24px' }}>
                {FLOW_C.markets.map((market, i) => (
                    <Rise key={market.id} index={i}>
                        <PredictionCard market={market} dataDemo={i === 0 ? DEMO_TARGET.predCard : undefined} />
                    </Rise>
                ))}
            </Flex>
        </Box>
    );
}
