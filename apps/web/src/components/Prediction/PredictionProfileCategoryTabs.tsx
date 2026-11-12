'use client';

import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';

import { IS_APPLE, IS_SAFARI } from '#/constants/browser.js';
import { Category, usePredictionProfileTab } from '#/hooks/prediction/usePredictionProfileTab.js';

const categories = [
    { value: Category.Positions, label: <Trans>Positions</Trans> },
    { value: Category.Trades, label: <Trans>Trades</Trans> },
];

export function PredictionProfileCategoryTabs() {
    const [currentTab, setCurrentTab] = usePredictionProfileTab();

    return (
        <UnderlineTabs
            sticky={false}
            className={cn(
                'sticky z-30',
                IS_APPLE && IS_SAFARI
                    ? 'top-[calc(var(--mobile-header-offset,54px)-1px)]'
                    : 'top-[var(--mobile-header-offset,54px)]',
            )}
        >
            {categories.map((tab) => (
                <UnderlineTab
                    key={tab.value}
                    active={currentTab === tab.value}
                    onClick={() => setCurrentTab(tab.value)}
                >
                    {tab.label}
                </UnderlineTab>
            ))}
        </UnderlineTabs>
    );
}
