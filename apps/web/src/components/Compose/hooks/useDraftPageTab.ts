'use client';

import { useRouter, useRouterState } from '@tanstack/react-router';
import { useCallback } from 'react';
import urlcat from 'urlcat';

import { DraftPageTab } from '#/types/compose.js';

// The active drafts tab lives in the `?tab=` search param so the header and the list share it
export function useDraftPageTab() {
    const { history } = useRouter();
    const tab = useRouterState({
        select: (state) =>
            (state.location.search as { tab?: string }).tab === DraftPageTab.Scheduled
                ? DraftPageTab.Scheduled
                : DraftPageTab.Draft,
    });

    const setTab = useCallback(
        (next: DraftPageTab) => {
            history.replace(urlcat('/draft', { tab: next }));
        },
        [history],
    );

    return [tab, setTab] as const;
}
