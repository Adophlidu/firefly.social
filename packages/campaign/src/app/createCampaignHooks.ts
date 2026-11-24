// No 'use client': a factory exported from a client module would become a client reference.
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useAsyncFn } from 'react-use';

import type { CampaignApp } from '#/app/createCampaignApp.js';
import { isEmbedded } from '#/bridge/isEmbedded.js';
import { DOWNLOAD_APP_URL, tryOpenFireflyApp } from '#/bridge/tryOpenFireflyApp.js';
import { POLYMARKET_ACCOUNT_NOT_FOUND } from '#/polymarket/account.js';

const LOGIN_STATE_QUERY_KEY = ['loginState'] as const;

/** Login and account-scoped query hooks bound to one campaign app. */
export function createCampaignHooks(app: CampaignApp) {
    /**
     * The current token, or null when signed out. Resolves to null instead of throwing: a failed
     * refetch would keep the last token as `data`, so a logout would never be noticed.
     */
    function useLoginState() {
        return useQuery({
            queryKey: LOGIN_STATE_QUERY_KEY,
            // Every minute while signed in, every second while waiting for a login.
            refetchInterval: (query) => (query.state.data ? 1000 * 60 : 1000),
            queryFn: () => app.auth.getAccessToken().catch(() => null),
        });
    }

    /** Sign in through the host: the native app, the embedding firefly.social page, or the app download link. */
    function useLogin() {
        const queryClient = useQueryClient();

        return useAsyncFn(async () => {
            if (nativeBridgeProvider.supported) {
                await nativeBridgeProvider.request(SupportedMethod.LOGIN, { platform: 'firefly' });
                await queryClient.invalidateQueries({ queryKey: LOGIN_STATE_QUERY_KEY });
                return;
            }

            if (isEmbedded()) {
                await iframeBridgeProvider.request(IframeBridgeMethod.LOGIN, { forceOpen: true });
                await queryClient.invalidateQueries({ queryKey: LOGIN_STATE_QUERY_KEY });
                return;
            }

            if (getMobileDevice() !== 'unknown') {
                const appOpened = await tryOpenFireflyApp();
                if (appOpened) return;
            }

            window.open(DOWNLOAD_APP_URL, '_blank', 'noopener,noreferrer');
        }, [queryClient]);
    }

    /**
     * Keeps account-scoped queries (under `app.accountQueryKey`) in step with the login token:
     * dropped on logout, refetched when the token changes (an account switch, or a refresh of the
     * same account), so the page never keeps showing the previous account's data.
     */
    function useAccountQuerySync(token: string | null | undefined, onChange?: (signedIn: boolean) => void) {
        const queryClient = useQueryClient();
        const previousRef = useRef(token);
        const onChangeRef = useRef(onChange);
        onChangeRef.current = onChange;

        useEffect(() => {
            const previous = previousRef.current;
            previousRef.current = token;
            // undefined = the first token read is still in flight; nothing to sync yet.
            if (token === undefined || previous === token) return;

            onChangeRef.current?.(!!token);
            if (!token) {
                queryClient.removeQueries({ queryKey: app.accountQueryKey });
            } else if (previous) {
                void queryClient.invalidateQueries({ queryKey: app.accountQueryKey });
            }
        }, [token, queryClient]);
    }

    /** Firefly nickname + avatar for the signed-in user. */
    function useAccountProfile() {
        const loginState = useLoginState();
        return useQuery({
            queryKey: [...app.accountQueryKey, 'account-profile'],
            enabled: !!loginState.data,
            queryFn: ({ signal }) => app.fetchAccountConnectionProfile(signal),
            staleTime: 1000 * 60 * 5,
        });
    }

    /** The signed-in user's Polymarket account (proxy address); idle while signed out. */
    function usePolymarketAccount() {
        const loginState = useLoginState();
        return useQuery({
            queryKey: [...app.accountQueryKey, 'polymarket-account'],
            enabled: !!loginState.data,
            queryFn: ({ signal }) => app.fetchPolymarketAccount(signal),
            // A user without an account is an answer, not a failure worth retrying.
            retry: (failureCount, error) => error.message !== POLYMARKET_ACCOUNT_NOT_FOUND && failureCount < 2,
        });
    }

    return { useLoginState, useLogin, useAccountQuerySync, useAccountProfile, usePolymarketAccount };
}
