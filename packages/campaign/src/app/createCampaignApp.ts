import { FireflyAuthClient } from '@dimensiondev/auth';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';
import { installFireflyDevKeyFetch } from '@dimensiondev/utils/fireflyDevKey';

import { createAccountConnectionApi } from '#/app/account.js';
import { type CampaignTokenSource, createRequestFireflyApi } from '#/app/fireflyApi.js';
import { type CampaignHostsOptions, createCampaignHosts } from '#/app/hosts.js';
import { createNativeTokenSource } from '#/bridge/nativeTokenSource.js';
import { createOpenFireflyPage } from '#/bridge/openFireflyPage.js';
import { createPolymarketAccountApi } from '#/polymarket/account.js';

export interface CampaignAppOptions extends CampaignHostsOptions {
    /** Next.js `basePath` of the microsite, e.g. `/campaigns-iframe`. */
    basePath: string;
    /** Exception-tracker service name, e.g. `firefly-campaign-cs2`. */
    serviceName: string;
    /** Prefix of every query holding the signed-in account's data, e.g. `['cs2-major', 'account']`. */
    accountQueryKey: readonly string[];
}

export type CampaignApp = ReturnType<typeof createCampaignApp>;

/**
 * The per-microsite runtime: backend selection, the shared Firefly session and the API client.
 * Create it once in the app (`src/configs/campaign.ts`) and import it everywhere.
 */
export function createCampaignApp(options: CampaignAppOptions) {
    const hosts = createCampaignHosts(options);

    // api-dev rejects keyless requests: the key is shared through apps/web's dev-key cookie, readable
    // here because the embed is same-origin. Covers the token rotation requests too.
    if (typeof window !== 'undefined') installFireflyDevKeyFetch();

    /**
     * On the web: the shared `firefly-state` session, with JWT v3 rotation coordinated across every
     * firefly.social sub-site and rotating against the backend this page talks to. In the Firefly
     * app: the app's current token on every read, so a logout or account switch there shows up at
     * once. The bridge is injected before page scripts run, so it is readable here.
     */
    const isNativeHost = typeof window !== 'undefined' && nativeBridgeProvider.supported;
    const auth: CampaignTokenSource = isNativeHost
        ? createNativeTokenSource()
        : new FireflyAuthClient({ mode: 'web', fireflyRootUrl: hosts.getFireflyApiUrl });
    const requestFireflyApi = createRequestFireflyApi(hosts.getFireflyApiUrl, auth);

    return {
        ...hosts,
        ...createAccountConnectionApi(requestFireflyApi),
        ...createPolymarketAccountApi(requestFireflyApi),
        openFireflyPage: createOpenFireflyPage(hosts.getFireflyWebOrigin),
        basePath: options.basePath,
        serviceName: options.serviceName,
        vercelEnv: options.vercelEnv,
        accountQueryKey: options.accountQueryKey,
        auth,
        requestFireflyApi,
    };
}
