import { normalizeNativeToken } from '@dimensiondev/auth';
import { SupportedMethod } from '@dimensiondev/native-bridge';

import type { CampaignTokenSource } from '#/app/fireflyApi.js';
import { requestNativeBridge } from '#/bridge/requestNativeBridge.js';

/**
 * The token inside the Firefly app WebView, read from the app on every call (no cache), so a
 * logout or account switch in the app is seen on the next read. Never rotates: the app owns token
 * freshness, and rotating here would spend its single-use refresh token.
 */
export function createNativeTokenSource(): CampaignTokenSource {
    const read = async () => normalizeNativeToken(await requestNativeBridge(SupportedMethod.GET_AUTHORIZATION, {}));
    return { getAccessToken: read, refresh: read };
}
