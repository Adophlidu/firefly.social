'use client';

import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useDraftPageTab } from '#/components/Compose/hooks/useDraftPageTab.js';
import { captureScheduleTabClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { DraftPageTab } from '#/types/compose.js';

// Segmented control shown in the modal header in place of the "Drafts" title
export const DraftTabs = memo(function DraftTabs() {
    const [currentTab, setCurrentTab] = useDraftPageTab();

    return (
        <div className="-my-1 inline-flex h-8 items-center rounded-md border border-secondaryLine bg-thirdBottom p-0.5">
            <span className="sr-only">
                <Trans>Drafts</Trans>
            </span>
            {[
                {
                    type: DraftPageTab.Draft,
                    title: <Trans>Unsent posts</Trans>,
                },
                {
                    type: DraftPageTab.Scheduled,
                    title: <Trans>Scheduled</Trans>,
                },
            ].map(({ type, title }) => (
                <ClickableButton
                    key={type}
                    aria-pressed={currentTab === type}
                    className={cn(
                        'inline-flex h-full items-center whitespace-nowrap rounded px-3 text-sm font-medium transition-colors',
                        currentTab === type ? 'bg-lightBg text-highlight' : 'text-second hover:text-highlight',
                    )}
                    onClick={() => {
                        if (currentTab === type) return;
                        setCurrentTab(type);
                        if (type === DraftPageTab.Scheduled) captureScheduleTabClickEvent();
                    }}
                >
                    {title}
                </ClickableButton>
            ))}
        </div>
    );
});
