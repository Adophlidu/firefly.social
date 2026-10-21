import { mainnet } from 'viem/chains';

import { loadWagmiClient } from '#/configs/wagmiClientLoader.js';
import { getWalletClientRequired } from '#/helpers/getWalletClientRequired.js';
import { createLensSessionFromCredentials } from '#/providers/lens/createLensSession.js';
import { loginLensProfile, type LoginReturn } from '#/providers/lens/loginLensProfile.js';
import type { Account } from '#/providers/types/Account.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { bindOrRestoreFireflySession } from '#/services/bindOrRestoreFireflySession.js';

async function createAccountWithCredentials(credentials: LoginReturn, profile: Profile, signal?: AbortSignal) {
    const session = createLensSessionFromCredentials(profile.profileId, credentials);

    const fireflySession = await bindOrRestoreFireflySession(session, signal);

    return {
        session,
        profile,
        fireflySession,
    } satisfies Account;
}

export async function createAccountForProfileId(profile: Profile, signal?: AbortSignal) {
    const { wagmiConfig } = await loadWagmiClient();
    const walletClient = await getWalletClientRequired(wagmiConfig, { chainId: mainnet.id });
    const credentials = await loginLensProfile(profile, {
        ownerOrManager: walletClient.account.address,
        signMessage: (message) => walletClient.signMessage({ message }),
    });

    const account = await createAccountWithCredentials(credentials, profile, signal);

    return { account } as const;
}
