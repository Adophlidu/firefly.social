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

export function useLoginState() {
    return useQuery({
        queryKey: ['loginState'],
        refetchInterval: (query) => {
            const token = query?.state?.data;
            return token ? 1000 * 60 : 1000;
        }, // Check every minute if logged in, otherwise check every second
        queryFn: () => getFireflyToken(),
    });
}

export function useLogin() {
    const queryClient = useQueryClient();

    return useAsyncFn(async () => {
        console.log('Initiating login process...');
        if (nativeBridgeProvider.supported) {
            console.log('Triggering native login...');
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
