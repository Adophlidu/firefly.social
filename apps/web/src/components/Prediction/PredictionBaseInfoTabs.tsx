'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useContext } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { TakesFilterButton } from '#/components/Takes/TakesFilterButton.js';
import { IS_APPLE, IS_SAFARI } from '#/constants/browser.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { BetsEventInfoTab, useBetsEventInfoTab } from '#/hooks/prediction/useBetsEventInfoTab.js';
import {
    captureOpinionEventTabClick,
    capturePolymarketEventTabClick,
} from '#/providers/telemetry/capturePolymarketEvent.js';

const tabs = [
    { value: BetsEventInfoTab.Comments, label: <Trans>Takes</Trans> },
    { value: BetsEventInfoTab.TopHolders, label: <Trans>Top Holders</Trans> },
    { value: BetsEventInfoTab.Trades, label: <Trans>Trades</Trans> },
    { value: BetsEventInfoTab.Info, label: <Trans>Info</Trans> },
    {
        value: BetsEventInfoTab.Resolution,
        label: (
            <Trans id="bets-resolution" comment="Resolution">
                Resolution
            </Trans>
        ),
    },
];

interface PredictionBaseInfoTabsProps {
    showResolution?: boolean;
    eventSlug?: string;
}
// Comments is a new tab not yet in the analytics tab schema; omitting it here
// makes tab-click telemetry gracefully no-op for Comments (see handleTabChange).
type TrackedEventTab = 'Top holders' | 'Trades' | 'Info' | 'Resolution';
const tabNameMap: Partial<Record<BetsEventInfoTab, TrackedEventTab>> = {
    [BetsEventInfoTab.TopHolders]: 'Top holders',
    [BetsEventInfoTab.Trades]: 'Trades',
    [BetsEventInfoTab.Info]: 'Info',
    [BetsEventInfoTab.Resolution]: 'Resolution',
};

export const PredictionBaseInfoTabs = memo<PredictionBaseInfoTabsProps>(function PredictionBaseInfoTabs({
    showResolution,
    eventSlug,
}) {
    const { platform } = useContext(PredictionContext);
    // Comments tab is Polymarket-only (not Opinion), for every event with a slug.
    const showComments = FEATURE_FLAGS.comments && platform === PredictionPlatform.Polymarket && !!eventSlug;
    const [tab, setTab] = useBetsEventInfoTab(showResolution, showComments);

    const handleTabChange = (newTab: BetsEventInfoTab) => {
        setTab(newTab);
        if (!eventSlug) return;

        const tabName = tabNameMap[newTab];
        if (!tabName) return;

        if (platform === 'polymarket') {
            capturePolymarketEventTabClick(eventSlug, tabName);
        } else if (platform === 'opinion') {
            captureOpinionEventTabClick(eventSlug, tabName);
        }
    };

    return (
        <UnderlineTabs
            sticky={false}
            size="md"
            trailing={
                showComments && tab === BetsEventInfoTab.Comments ? <TakesFilterButton surface="prediction" /> : null
            }
            className={cn(
                'sticky z-30 mt-4 px-4',
                IS_APPLE && IS_SAFARI
                    ? 'top-[calc(var(--mobile-header-offset,54px)-1px)]'
                    : 'top-[var(--mobile-header-offset,54px)]',
            )}
        >
            {tabs
                .filter((tab) => {
                    if (!showResolution && tab.value === BetsEventInfoTab.Resolution) return false;
                    if (!showComments && tab.value === BetsEventInfoTab.Comments) return false;
                    return true;
                })
                .map((item) => (
                    <UnderlineTab
                        key={item.value}
                        active={tab === item.value}
                        onClick={() => handleTabChange(item.value)}
                    >
                        {item.label}
                    </UnderlineTab>
                ))}
        </UnderlineTabs>
    );
});
