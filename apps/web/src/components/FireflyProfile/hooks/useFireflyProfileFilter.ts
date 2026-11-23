'use client';

import { useRouter } from '@bprogress/next';
import { startTransition, useCallback, useOptimistic } from 'react';

import type { FireflyAssetsFilter, FireflyProfileTab, FireflyTradesFilter } from '#/constants/fireflyProfile.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';

/** The pill sub-tab lives in the URL; the pill flips at once while the route navigates. */
export function useFireflyProfileFilter<T extends FireflyAssetsFilter | FireflyTradesFilter>(
    tab: FireflyProfileTab.Assets | FireflyProfileTab.Trades,
    filter: T,
) {
    const router = useRouter();
    const { uid } = useFireflyProfile();
    const [optimisticFilter, setOptimisticFilter] = useOptimistic(filter);

    const onChange = useCallback(
        (next: T) => {
            startTransition(() => {
                setOptimisticFilter(next);
                router.replace(getFireflyProfileUrl(uid, tab, next), { scroll: false });
            });
        },
        [router, uid, tab, setOptimisticFilter],
    );

    return [optimisticFilter, onChange] as const;
}
