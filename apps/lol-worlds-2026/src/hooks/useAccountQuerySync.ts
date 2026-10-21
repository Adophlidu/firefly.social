'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { resetTelemetryAccountId } from '#/providers/telemetry/captureLolEvent.js';

/** Prefix of every query whose data belongs to the signed-in account. */
export const ACCOUNT_QUERY_KEY = ['lol-worlds', 'account'] as const;

/**
 * Keeps account-scoped queries in step with the login token: dropped on logout, refetched when
 * the token changes (an account switch, or a refresh of the same account), so the page never
 * keeps showing the previous account's entry, address or balance.
 */
export function useAccountQuerySync(token: string | null | undefined) {
    const queryClient = useQueryClient();
    const previousRef = useRef(token);

    useEffect(() => {
        const previous = previousRef.current;
        previousRef.current = token;
        // undefined = the first token read is still in flight; nothing to sync yet.
        if (token === undefined || previous === token) return;

        resetTelemetryAccountId(!!token);
        if (!token) {
            queryClient.removeQueries({ queryKey: ACCOUNT_QUERY_KEY });
        } else if (previous) {
            void queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
        }
    }, [token, queryClient]);
}
