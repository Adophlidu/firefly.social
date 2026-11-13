'use client';

import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useSelectedLayoutSegment } from 'next/navigation.js';
import { memo, type ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { FIREFLY_PROFILE_TABS, FireflyProfileTab, isFireflyProfileTab } from '#/constants/fireflyProfile.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';

const TAB_TITLES: Record<FireflyProfileTab, ReactNode> = {
    [FireflyProfileTab.Portfolio]: <Trans>Portfolio</Trans>,
    [FireflyProfileTab.Assets]: <Trans>Assets</Trans>,
    [FireflyProfileTab.Takes]: <Trans>Takes</Trans>,
    [FireflyProfileTab.Trades]: <Trans>Trades</Trans>,
};

/** Same sticky shell as ProfileCategoryTabs, docked under the 64px outlined title bar. */
export const FireflyProfileTabs = memo(function FireflyProfileTabs({ uid }: { uid: string }) {
    const segment = useSelectedLayoutSegment();
    const tab = segment && isFireflyProfileTab(segment) ? segment : FireflyProfileTab.Portfolio;
    return (
        <div className="sticky top-0 z-20 mt-[-64px] flex h-[112px] items-center border-b border-lightLineSecond bg-primaryBottom px-6 pt-[64px] dark:border-line">
            <UnderlineTabs
                size="md"
                sticky={false}
                branded={false}
                className="min-w-0 flex-1 border-b-0 bg-transparent px-0 [&_nav]:gap-4"
            >
                {FIREFLY_PROFILE_TABS.map((type) => (
                    <UnderlineTab
                        key={type}
                        component={Link}
                        replace
                        active={tab === type}
                        href={getFireflyProfileUrl(uid, type)}
                        // Figma: no side padding, 3px pink underline under the active tab, muted inactive tabs.
                        className={cn(
                            'border-b-[3px] px-0 font-semibold',
                            tab === type ? 'border-[#EC4E9D]' : 'text-main/50',
                        )}
                    >
                        {TAB_TITLES[type]}
                    </UnderlineTab>
                ))}
            </UnderlineTabs>
        </div>
    );
});
