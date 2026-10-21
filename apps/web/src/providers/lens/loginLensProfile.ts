import { envs } from '@dimensiondev/envs/web';
import { SeverityError } from '@dimensiondev/utils/error';
import type { SignMessage } from '@lens-protocol/client';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import {
    authenticateLens,
    getLensAuthenticatedAddress,
    type LensAuthenticationTokens,
    type LensChallengeRequest,
} from '#/providers/lens/lensAuthenticationApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface LoginOptions {
    ownerOrManager: string;
    useMemoryStorage?: boolean;
    signMessage: SignMessage;
}

export interface LoginReturn extends LensAuthenticationTokens {
    address: string;
}

export async function loginLensProfile(profile: Profile, options: LoginOptions): Promise<LoginReturn> {
    const address = safeEvmAddress(options.ownerOrManager);
    const request: LensChallengeRequest =
        profile.profileType === 'AccountManaged'
            ? {
                  accountManager: {
                      manager: address,
                      account: safeEvmAddress(profile.profileId),
                      app: envs.external.NEXT_PUBLIC_LENS_APP_ADDRESS,
                  },
              }
            : {
                  accountOwner: {
                      owner: address,
                      account: safeEvmAddress(profile.profileId),
                      app: envs.external.NEXT_PUBLIC_LENS_APP_ADDRESS,
                  },
              };
    try {
        const tokens = await authenticateLens(request, options.signMessage);
        return {
            ...tokens,
            address: getLensAuthenticatedAddress(tokens.idToken),
        };
    } catch {
        throw new SeverityError(`Failed to login on Lens`);
    }
}
