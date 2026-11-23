import {
    nativeBridgeProvider,
    type RequestArguments,
    type ResponseResult,
    SupportedMethod,
} from '@dimensiondev/native-bridge';
import { delay } from '@dimensiondev/utils/delay';

import { isIOSNativeBridge, waitForNativeBridgeReady } from '#/bridge/waitForNativeBridgeReady.js';

const IOS_BRIDGE_RETRY_DELAY = 300;

function isBridgeTimeoutError(error: unknown) {
    return `${error}`.toLowerCase().includes('timeout');
}

function isUserNavigationMethod(method: SupportedMethod) {
    return method === SupportedMethod.OPEN_URL;
}

/** A native bridge call that waits for the iOS WebView to be ready and retries once on an iOS timeout. */
export async function requestNativeBridge<T extends SupportedMethod>(
    method: T,
    params: RequestArguments[T],
): Promise<ResponseResult[T]> {
    const skipReadyWait = isUserNavigationMethod(method);

    if (!skipReadyWait) {
        await waitForNativeBridgeReady();
    }

    try {
        return await nativeBridgeProvider.request(method, params);
    } catch (error) {
        if (!isIOSNativeBridge() || !isBridgeTimeoutError(error)) {
            throw error;
        }

        if (!skipReadyWait) {
            await delay(IOS_BRIDGE_RETRY_DELAY);
            await waitForNativeBridgeReady(IOS_BRIDGE_RETRY_DELAY);
        }
        return nativeBridgeProvider.request(method, params);
    }
}
