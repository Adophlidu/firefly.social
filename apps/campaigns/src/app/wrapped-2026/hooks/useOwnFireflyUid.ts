'use client';

import { useQuery } from '@tanstack/react-query';

import { campaign } from '#/app/wrapped-2026/campaign.js';

/** Display UID of the signed-in Firefly account. Idle while signed out. */
export function useOwnFireflyUid(token: string | null | undefined) {
    return useQuery({
        queryKey: [...campaign.accountQueryKey, 'firefly-uid'],
        enabled: !!token,
        staleTime: Infinity,
        queryFn: async ({ signal }) => (await campaign.fetchFireflyAccountId(signal)) ?? null,
    });
}
