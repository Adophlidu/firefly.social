'use client';

import { useQuery } from '@tanstack/react-query';

import { ACCOUNT_QUERY_KEY } from '#/hooks/useAccountQuerySync.js';
import { useLoginState } from '#/hooks/useLogin.js';
import { fetchAccountConnectionProfile } from '#/services/account/connection.js';

/** Firefly nickname + avatar for the signed-in user. */
export function useAccountProfile() {
    const loginState = useLoginState();
    return useQuery({
        queryKey: [...ACCOUNT_QUERY_KEY, 'account-profile'],
        enabled: !!loginState.data,
        queryFn: ({ signal }) => fetchAccountConnectionProfile(signal),
        staleTime: 1000 * 60 * 5,
    });
}
