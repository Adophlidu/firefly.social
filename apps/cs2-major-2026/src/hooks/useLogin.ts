import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAsyncFn } from 'react-use';

import { FireflyPlatform } from '#/constants/enum.js';
import { DOWNLOAD_APP_URL } from '#/constants/index.js';
import { getFireflyToken } from '#/helpers/getFireflyToken.js';
import { getMobileDevice } from '#/helpers/getMobileDevice.js';
import { isEmbedded } from '#/helpers/isEmbedded.js';
import { tryOpenFireflyApp } from '#/helpers/tryOpenFireflyApp.js';

/**
 * The current token, or null when signed out. Resolves to null instead of throwing: a failed
 * refetch would keep the last token as `data`, so a logout would never be noticed.
 */
export function useLoginState() {
    return useQuery({
        queryKey: ['loginState'],
        // Every minute while signed in, every second while waiting for a login.
        refetchInterval: (query) => (query.state.data ? 1000 * 60 : 1000),
        queryFn: () => getFireflyToken().catch(() => null),
    });
}

export function useLogin() {
    const queryClient = useQueryClient();

    return useAsyncFn(async () => {
        if (nativeBridgeProvider.supported) {
            await nativeBridgeProvider.request(SupportedMethod.LOGIN, {
                platform: FireflyPlatform.Firefly,
            });
            await queryClient.invalidateQueries({
                queryKey: ['loginState'],
            });
            return;
        }

        if (isEmbedded()) {
            await iframeBridgeProvider.request(IframeBridgeMethod.LOGIN, {
                forceOpen: true,
            });
            await queryClient.invalidateQueries({
                queryKey: ['loginState'],
            });
            return;
        }

        if (getMobileDevice() !== 'unknown') {
            const appOpened = await tryOpenFireflyApp();
            if (appOpened) return;
        }

        if (typeof window !== 'undefined') {
            window.open(DOWNLOAD_APP_URL, '_blank', 'noopener,noreferrer');
        }
    }, [queryClient]);
}
