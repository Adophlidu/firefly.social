'use client';

import type { PredictionPlatform } from '@dimensiondev/enums';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { IS_APPLE, IS_SAFARI } from '#/constants/browser.js';
import { MarketsAccountTabType } from '#/providers/prediction/polymarket/constants.js';
import {
    captureOpinionEventTabClick,
    capturePolymarketEventTabClick,
} from '#/providers/telemetry/capturePolymarketEvent.js';

const tabNameMap = {
    [MarketsAccountTabType.Markets]: 'Markets',
    [MarketsAccountTabType.Positions]: 'Positions',
    [MarketsAccountTabType.Orders]: 'Open order',
} as const;

interface Props {
    platform: PredictionPlatform;
    eventSlug: string;
    currentTab: MarketsAccountTabType;
    onTabChange: (tab: MarketsAccountTabType) => void;
}

export const MarketsAccountDataTab = memo<Props>(function MarketsAccountDataTab({
    platform,
    eventSlug,
    currentTab,
    onTabChange,
}) {
    return (
        <UnderlineTabs
            sticky={false}
            size="md"
            className={cn(
                'sticky z-30 mt-4 px-4',
                IS_APPLE && IS_SAFARI
                    ? 'top-[calc(var(--mobile-header-offset,54px)-1px)]'
                    : 'top-[var(--mobile-header-offset,54px)]',
            )}
        >
            {[
                { value: MarketsAccountTabType.Markets, label: <Trans>Markets</Trans> },
                { value: MarketsAccountTabType.Positions, label: <Trans>Positions</Trans> },
                { value: MarketsAccountTabType.Orders, label: <Trans>Open Orders</Trans> },
            ].map((tab) => (
                <UnderlineTab
                    key={tab.value}
                    active={currentTab === tab.value}
                    onClick={() => {
                        onTabChange(tab.value);
                        const tabName = tabNameMap[tab.value];
                        if (!tabName) return;
                        if (platform === 'polymarket') {
                            capturePolymarketEventTabClick(eventSlug, tabName);
                        } else if (platform === 'opinion') {
                            captureOpinionEventTabClick(eventSlug, tabName);
                        }
                    }}
                >
                    {tab.label}
                </UnderlineTab>
            ))}
        </UnderlineTabs>
    );
});
