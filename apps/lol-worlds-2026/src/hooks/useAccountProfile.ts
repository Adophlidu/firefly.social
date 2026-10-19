'use client';

import { useQuery } from '@tanstack/react-query';

import { useLoginState } from '#/hooks/useLogin.js';
import { fetchAccountConnectionProfile } from '#/services/account/index.js';

/** Firefly nickname + avatar for the signed-in user. */
export function useAccountProfile() {
    const loginState = useLoginState();
    return useQuery({
        queryKey: ['lol-worlds', 'account-profile'],
        enabled: !!loginState.data,
        queryFn: ({ signal }) => fetchAccountConnectionProfile(signal),
        staleTime: 1000 * 60 * 5,
    });
}
