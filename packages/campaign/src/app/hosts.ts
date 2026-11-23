import { VERCEL_ENV } from '@dimensiondev/enums';

const FIREFLY_PROD_API_URL = 'https://api.firefly.land';
const FIREFLY_DEV_API_URL = 'https://api-dev.firefly.land';

/** Production hosts that share the firefly.social session (a standalone campaign domain has none). */
const PROD_SESSION_HOSTNAMES = new Set(['firefly.social', 'www.firefly.social']);

export interface CampaignHostsOptions {
    /** The campaign's own production domain, e.g. `firefly-cs2-major-2026.firefly.social`. */
    standaloneHost: string;
    /** Explicit `NEXT_PUBLIC_API_URL`: wins over every other rule (local dev against a chosen backend). */
    apiUrl?: string;
    /** `NEXT_PUBLIC_VERCEL_ENV`, used only during SSR where there is no hostname. */
    vercelEnv?: string;
}

export interface CampaignHosts {
    /** The Firefly API origin for this page, resolved per call. */
    getFireflyApiUrl(): string;
    /** The firefly.social web origin matching where this page runs (staging QA stays on staging). */
    getFireflyWebOrigin(): string;
    /** Hosts served by the production backend: firefly.social and the standalone domain. */
    isProductionHost(hostname: string): boolean;
    /** firefly.social itself, where the page reads the production session. */
    isProductionSessionHost(hostname: string): boolean;
}

/**
 * Backend selection for a campaign microsite. Every environment embeds the same standalone
 * build, so the backend cannot be baked in at build time; inside the iframe `location.hostname`
 * is the embedding host (firefly.social vs staging.firefly.social), which is the signal used.
 */
export function createCampaignHosts({ standaloneHost, apiUrl, vercelEnv }: CampaignHostsOptions): CampaignHosts {
    const productionHostnames = new Set([...PROD_SESSION_HOSTNAMES, standaloneHost]);

    const isProductionHost = (hostname: string) => productionHostnames.has(hostname);
    const isProductionSessionHost = (hostname: string) => PROD_SESSION_HOSTNAMES.has(hostname);

    /**
     * QA override: `?api=prod` / `?api=dev` on the standalone domain. Ignored where the page reads
     * the production session, or `?api=dev` would send that token to api-dev.
     */
    function queryOverrideApiUrl(): string | null {
        if (typeof window === 'undefined' || isProductionSessionHost(window.location.hostname)) return null;
        const override = new URLSearchParams(window.location.search).get('api');
        if (override === 'prod') return FIREFLY_PROD_API_URL;
        if (override === 'dev') return FIREFLY_DEV_API_URL;
        return null;
    }

    return {
        isProductionHost,
        isProductionSessionHost,
        getFireflyApiUrl() {
            if (apiUrl) return apiUrl;

            const override = queryOverrideApiUrl();
            if (override) return override;

            if (typeof window === 'undefined') {
                return vercelEnv === VERCEL_ENV.Production ? FIREFLY_PROD_API_URL : FIREFLY_DEV_API_URL;
            }

            return isProductionHost(window.location.hostname) ? FIREFLY_PROD_API_URL : FIREFLY_DEV_API_URL;
        },
        getFireflyWebOrigin() {
            if (typeof window !== 'undefined' && !isProductionHost(window.location.hostname)) {
                return 'https://staging.firefly.social';
            }
            return 'https://firefly.social';
        },
    };
}
