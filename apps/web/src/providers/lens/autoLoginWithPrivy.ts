import { SeverityError } from '@dimensiondev/utils/error';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';

import { ensureCreatedFireflyWallet } from '#/helpers/ensureCreatedFireflyWallet.js';
import { signMessageWithPrivy } from '#/providers/firefly/endpoint/signMessageWithPrivy.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { createLensSessionFromCredentials } from '#/providers/lens/createLensSession.js';
import { getProfilesByAddress } from '#/providers/lens/getProfilesByAddress.js';
import { loginLensProfile } from '#/providers/lens/loginLensProfile.js';
import type { Account } from '#/providers/types/Account.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

async function getProfileNeedToLogin(profileId: string) {
    const privyEvmWallet = (await ensureCreatedFireflyWallet('eth'))?.address;
    if (!privyEvmWallet) throw new SeverityError('No privy evm wallet found.');

    // This runs inside the Lens token refresh (refreshLensSession's fallback), when the stored
    // token is already expired: sending it would wait on that same refresh.
    const profiles = await getProfilesByAddress(privyEvmWallet, { withSession: false });
    if (!profiles.length) throw new SeverityError('The privy wallet does not have managed or owned lens profile.');

    const profileToLogin = profiles.find((x) => isSameEthereumAddress(x.profileId, profileId));
    if (!profileToLogin)
        throw new SeverityError('The privy wallet is not a manager or owner for current lens profile.');

    return {
        profileToLogin,
        privyEvmWallet,
    };
}

export async function autoLoginProfileWithPrivy(profile: Profile, address: string) {
    // 1. login lens
    const credentials = await loginLensProfile(profile, {
        ownerOrManager: address,
        signMessage: async (message) => {
            const result = await signMessageWithPrivy(message);
            return result.signature;
        },
    });

    // 2. create new account
    const lensSession = createLensSessionFromCredentials(profile.profileId, credentials);
    const account = {
        profile,
        session: lensSession,
        origin: 'force_restore',
        fireflySession: fireflySessionHolder.session ?? undefined,
    } satisfies Account;

    return { account } as const;
}

export async function autoLoginWithPrivy(profileId: string) {
    // 1. ensure privy wallet is owner or manager
    const { profileToLogin, privyEvmWallet } = await getProfileNeedToLogin(profileId);

    // 2. login lens
    return autoLoginProfileWithPrivy(profileToLogin, privyEvmWallet);
}
