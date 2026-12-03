'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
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
    { value: BetsEventInfoTab.Takes, label: <Trans>Takes</Trans> },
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
    const showTakes = FEATURE_FLAGS.takes && platform === PredictionPlatform.Polymarket && !!eventSlug;
    const [tab, setTab] = useBetsEventInfoTab(showResolution, showTakes);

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

    const filteredTabs = tabs.filter((item) => {
        if (!showResolution && item.value === BetsEventInfoTab.Resolution) return false;
        if (!showTakes && item.value === BetsEventInfoTab.Takes) return false;
        return true;
    });

    return (
        <div
            className={cn(
                'sticky z-30 mt-4 flex w-full items-center justify-between gap-2 border-b border-line bg-primaryBottom px-3 py-2',
                IS_APPLE && IS_SAFARI
                    ? 'top-[calc(var(--mobile-header-offset,54px)-1px)]'
                    : 'top-[var(--mobile-header-offset,54px)]',
            )}
        >
            <Tabs value={tab} onChange={handleTabChange} variant="filled">
                {filteredTabs.map((item) => (
                    <Tab key={item.value} value={item.value}>
                        {item.label}
                    </Tab>
                ))}
            </Tabs>
            {showTakes && tab === BetsEventInfoTab.Takes ? (
                <div className="flex shrink-0 items-center">
                    <TakesFilterButton surface="prediction" />
                </div>
            ) : null}
        </div>
    );
});
