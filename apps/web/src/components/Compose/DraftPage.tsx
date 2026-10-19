'use client';

import { Loading } from '@dimensiondev/ui/Loading';
import { memo, Suspense } from 'react';

import { DraftList } from '#/components/Compose/DraftList/index.js';
import { useDraftPageTab } from '#/components/Compose/hooks/useDraftPageTab.js';
import { ScheduleTaskList } from '#/components/Compose/ScheduleTaskList.js';
import { DraftPageTab } from '#/types/compose.js';

export const DraftPage = memo(function DraftPage() {
    const [currentTab] = useDraftPageTab();

    return (
        <div className="flex min-h-0 grow flex-col border-t border-line">
            <Suspense fallback={<Loading minHeight={478} />}>
                {currentTab === DraftPageTab.Draft ? <DraftList /> : <ScheduleTaskList />}
            </Suspense>
        </div>
    );
});
