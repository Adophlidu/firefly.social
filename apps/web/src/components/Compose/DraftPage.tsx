'use client';

import { useMount } from '@dimensiondev/hooks/useMount';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Loading } from '@dimensiondev/ui/Loading';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useLocation } from '@tanstack/react-router';
import { memo, Suspense, useState } from 'react';

import { DraftList } from '#/components/Compose/DraftList/index.js';
import { ScheduleTaskList } from '#/components/Compose/ScheduleTaskList.js';
import { captureScheduleTabClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { DraftPageTab } from '#/types/compose.js';

export const DraftPage = memo(function DraftPage() {
    const [currentTab, setCurrentTab] = useState(DraftPageTab.Draft);

    const location = useLocation();

    useMount(() => {
        const search = location.search;
        if (search.tab) setCurrentTab(search.tab);
    });

    return (
        <div className="flex min-h-0 grow flex-col">
            <div className="flex shrink-0 border-b border-line px-4">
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
                        className={cn(
                            'flex h-12 flex-1 items-center justify-center whitespace-nowrap font-bold transition-colors',
                            currentTab === type ? 'text-main' : 'text-third hover:text-main',
                        )}
                        onClick={() => {
                            setCurrentTab(type);
                            if (type === DraftPageTab.Scheduled) {
                                captureScheduleTabClickEvent();
                            }
                        }}
                    >
                        {/* Indicator hugs the label instead of spanning half the modal */}
                        <span className="relative flex h-full items-center">
                            {title}
                            {currentTab === type ? (
                                <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-fireflyBrand" />
                            ) : null}
                        </span>
                    </ClickableButton>
                ))}
            </div>
            <Suspense fallback={<Loading minHeight={478} />}>
                {currentTab === DraftPageTab.Draft ? <DraftList /> : <ScheduleTaskList />}
            </Suspense>
        </div>
    );
});
