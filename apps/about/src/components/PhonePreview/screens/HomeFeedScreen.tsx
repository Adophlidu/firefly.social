import { Flex } from '#/styled-system/jsx/index.js';

import { FLOW_B } from '#/fixtures/phonePreview/flowB.js';
import { FLOW_C } from '#/fixtures/phonePreview/flowC.js';
import { PredictionCard } from '#/components/PhonePreview/ui/PredictionCard.js';
import { TradeCard } from '#/components/PhonePreview/ui/TradeCard.js';
import { RewardBanner } from '#/components/PhonePreview/ui/RewardBanner.js';
import { SharedPost } from '#/components/PhonePreview/ui/SharedPost.js';
import { FLOW_A } from '#/fixtures/phonePreview/flowA.js';

import { postDemo } from '#/components/PhonePreview/demo/targets.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { PostCard } from '#/components/PhonePreview/ui/PostCard.js';
import { Rise } from '#/components/PhonePreview/ui/Rise.js';

/** Flow A1 — Posts feed: tap a post to open its detail page. */
export function HomeFeedScreen() {
    const { dispatch } = usePhoneApp();
    return (
        <Flex direction="column" gap="14px" style={{ padding: '0 12px 24px' }}>
            <RewardBanner tight />
            <SharedPost />
            <PredictionCard market={FLOW_C.markets[0]} dataDemo="pred-card" />
            <TradeCard trade={FLOW_B.trades[0]} buyDemo="trade-buy-0" />
            {FLOW_A.posts.map((post, i) => (
                <Rise key={i} index={i}>
                    <PostCard
                        post={post}
                        dataDemo={postDemo(i)}
                        onOpen={() => dispatch({ type: 'OPEN_POST', index: i })}
                    />
                </Rise>
            ))}
        </Flex>
    );
}
