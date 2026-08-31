import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { NotImplementedError } from '@dimensiondev/utils/error';
import { compact } from 'lodash-es';

import { kooSocialMediaProvider } from '#/providers/koo/KooSocialMedia.js';
import { nitterSocialMediaProvider } from '#/providers/nitter/NitterSocialMedia.js';
import { type OfficialSocialMedia, officialSocialMediaProvider } from '#/providers/twitter/OfficialSocialMedia.js';

const KOO_ENABLED = envs.external.NEXT_PUBLIC_KOO_SOCIAL === STATUS.Enabled;

function createProxy<T>(providers: Array<Partial<T>>): T {
    return new Proxy(
        {},
        {
            get(_, prop) {
                return async (...args: any[]) => {
                    if (prop === 'type') return 'proxy';

                    let latestError: unknown | null = null;

                    for (const provider of providers) {
                        const method = provider[prop as keyof T];
                        try {
                            if (typeof method === 'function') {
                                return method.call(provider, ...args);
                            }
                        } catch (error) {
                            latestError = error;

                            if (error instanceof NotImplementedError) {
                                continue; // Skip to the next provider if NotImplementedError is thrown
                            }
                        }
                    }

                    throw latestError || new Error(`Method ${String(prop)} not found on TwitterSocialMediaProxy`);
                };
            },
        },
    ) as T;
}

// KooSocial is a metered third-party scraper (100 requests/month on the free
// tier) proxied by Firefly's own backend — always tried last, after the free
// official + Nitter sources have both failed or thrown NotImplementedError.
export const twitterSocialMediaProxy = createProxy<OfficialSocialMedia>(
    compact([officialSocialMediaProvider, nitterSocialMediaProvider, KOO_ENABLED ? kooSocialMediaProvider : null]),
);

export const nitterSocialMediaProxy = createProxy<OfficialSocialMedia>(
    compact([nitterSocialMediaProvider, officialSocialMediaProvider, KOO_ENABLED ? kooSocialMediaProvider : null]),
);
