import { SEVEN_DAYS } from '@dimensiondev/constants/static';
import { Source } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { InvalidResultError } from '@dimensiondev/utils/error';
import { memoizePromise } from '@dimensiondev/utils/memoizePromise';
import { retry } from '@dimensiondev/utils/retry';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { mainnet } from 'viem/chains';

import { loadWagmiClient } from '#/configs/wagmiClientLoader.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { getWalletClientRequired } from '#/helpers/getWalletClientRequired.js';
import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { reportLensAccount } from '#/providers/firefly/report/reportLensAccount.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { getWalletClientForLensChain } from '#/providers/lens/getWalletClientForLensChain.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import { fetchLensAccount } from '#/providers/lens/lensProfileApi.js';
import {
    completeLensTransaction,
    LENS_TRANSACTION_RESULT_FIELDS,
    type LensTransactionOperation,
} from '#/providers/lens/lensTransactionApi.js';
import { account } from '#/providers/lens/metadata/Account.js';
import { LensSession } from '#/providers/lens/Session.js';
import { uploadLensMetadataToS3 } from '#/providers/lens/uploadLensMetadataToS3.js';
import type { Account } from '#/providers/types/Account.js';
import type { Profile, ProfileForSignup } from '#/providers/types/SocialMedia.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/authentication.ts#L19-L27
const LENS_CHALLENGE_MUTATION = `
    mutation FireflyLensChallenge($request: ChallengeRequest!) {
        value: challenge(request: $request) {
            id
            text
        }
    }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/authentication.ts#L91-L99
const LENS_AUTHENTICATE_MUTATION = `
    mutation FireflyLensAuthenticate($request: SignedAuthChallenge!) {
        value: authenticate(request: $request) {
            __typename
            ... on AuthenticationTokens {
                accessToken
                refreshToken
                idToken
            }
            ... on ExpiredChallengeError {
                reason
            }
            ... on ForbiddenError {
                reason
            }
            ... on WrongSignerError {
                reason
            }
        }
    }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/username.ts#L210-L218
const LENS_CAN_CREATE_USERNAME_QUERY = `
    query FireflyLensCanCreateUsername($request: CanCreateUsernameRequest!) {
        value: canCreateUsername(request: $request) {
            __typename
            ... on UsernameTaken {
                reason
            }
        }
    }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/accounts/account.ts#L151-L159
const LENS_CREATE_ACCOUNT_MUTATION = `
    mutation FireflyLensCreateAccountWithUsername($request: CreateAccountWithUsernameRequest!) {
        value: createAccountWithUsername(request: $request) {
            __typename
            ... on CreateAccountResponse {
                hash
            }
            ... on NamespaceOperationValidationFailed {
                reason
            }
            ... on UsernameTaken {
                reason
            }
${LENS_TRANSACTION_RESULT_FIELDS}
        }
    }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/authentication.ts#L195-L203
const LENS_SWITCH_ACCOUNT_MUTATION = `
    mutation FireflyLensSwitchAccount($request: SwitchAccountRequest!) {
        value: switchAccount(request: $request) {
            __typename
            ... on AuthenticationTokens {
                accessToken
                refreshToken
                idToken
            }
            ... on ForbiddenError {
                reason
            }
        }
    }
`;

type LensAuthenticationResult =
    | { __typename: 'AuthenticationTokens'; accessToken: string; refreshToken: string; idToken: string }
    | { __typename: 'ExpiredChallengeError' | 'ForbiddenError' | 'WrongSignerError'; reason: string };

interface LensAuthenticationTokens {
    accessToken: string;
    refreshToken: string;
    idToken: string;
}

const loginOnboardingUser = memoizePromise(
    async (address: string) => {
        const { wagmiConfig } = await loadWagmiClient();
        const walletClient = await getWalletClientRequired(wagmiConfig, { chainId: mainnet.id });
        const { value: challenge } = await queryLensGraphQL<
            { value: { id: string; text: string } },
            { request: { onboardingUser: { wallet: string; app?: string } } }
        >(
            'FireflyLensChallenge',
            LENS_CHALLENGE_MUTATION,
            {
                request: {
                    onboardingUser: {
                        wallet: address,
                        app: envs.external.NEXT_PUBLIC_LENS_APP_ADDRESS,
                    },
                },
            },
            undefined,
            { withSession: false },
        );
        const signature = await walletClient.signMessage({ message: challenge.text });
        const { value: authentication } = await queryLensGraphQL<
            { value: LensAuthenticationResult },
            { request: { id: string; signature: string } }
        >(
            'FireflyLensAuthenticate',
            LENS_AUTHENTICATE_MUTATION,
            { request: { id: challenge.id, signature } },
            undefined,
            { withSession: false },
        );
        if (authentication.__typename !== 'AuthenticationTokens') {
            throw new Error(authentication.reason || `Lens authentication failed: ${authentication.__typename}`);
        }
        return authentication;
    },
    (address: string) => `loginOnboardingUser-${address}`,
);
const uploadAccountMetadata = memoizePromise(
    async (profile: ProfileForSignup) => {
        const accountMetadata = account({
            id: crypto.randomUUID(),
            name: profile.displayName,
            bio: profile.bio || undefined,
            picture: profile.pfp || undefined,
        });
        return uploadLensMetadataToS3(accountMetadata);
    },
    (profile) => `${profile.handle}.${profile.displayName}.${profile.bio}.${profile.pfp}`,
);
const deployAccountContract = memoizePromise(
    async (accessToken: string, handle: string, metadataUri: string, _address: string) => {
        const { value } = await queryLensGraphQL<
            { value: LensTransactionOperation | null },
            { request: { username: { localName: string }; metadataUri: string } }
        >(
            'FireflyLensCreateAccountWithUsername',
            LENS_CREATE_ACCOUNT_MUTATION,
            { request: { username: { localName: handle }, metadataUri } },
            undefined,
            { accessToken },
        );
        if (!value) throw new Error('Lens account creation returned no operation result');
        return completeLensTransaction(value, undefined);
    },
    (accessToken: string, handle: string, metadataUri: string, _address: string) =>
        `${handle}-${metadataUri}-${_address}`,
);

export async function createLensAccount(profile: ProfileForSignup): Promise<Account> {
    if (!profile.handle) {
        throw new Error('Handle is required to create Lens account');
    }

    // 1. login to lens
    const walletClient = await getWalletClientForLensChain();
    const ownerAddress = safeEvmAddress(walletClient.account.address);
    const onboardingTokens = await loginOnboardingUser(ownerAddress);

    // 2. verify handle
    const { value: result } = await queryLensGraphQL<
        { value: { __typename: string; reason?: string } },
        { request: { localName: string } }
    >(
        'FireflyLensCanCreateUsername',
        LENS_CAN_CREATE_USERNAME_QUERY,
        { request: { localName: profile.handle } },
        undefined,
        { accessToken: onboardingTokens.accessToken },
    );
    switch (result.__typename) {
        case 'NamespaceOperationValidationPassed':
            break;
        case 'NamespaceOperationValidationFailed':
            throw new Error('You are unable to create a User Name');
        case 'NamespaceOperationValidationUnknown':
            throw new Error('Unable to verify User Name availability');
        case 'UsernameTaken':
            throw new Error('User Name is already taken');
        default:
            throw new Error('Unexpected error during User Name verification');
    }

    // 3. create account metadata
    const metadataUri = await uploadAccountMetadata(profile);

    // 4. deploy account contract
    const txHash = await deployAccountContract(onboardingTokens.accessToken, profile.handle, metadataUri, ownerAddress);

    // 5. switch to account owner session
    const lensAccount = await retry(
        async () => {
            const result = await fetchLensAccount({ txHash }, undefined, onboardingTokens.accessToken);
            if (!result) throw new InvalidResultError();

            return result;
        },
        { times: 20, interval: 300 },
    );
    if (!lensAccount) {
        throw new Error('Failed to fetch created Lens account');
    }

    const { value: ownerSession } = await queryLensGraphQL<
        { value: LensAuthenticationTokens | { __typename: 'ForbiddenError'; reason: string } },
        { request: { account: string } }
    >(
        'FireflyLensSwitchAccount',
        LENS_SWITCH_ACCOUNT_MUTATION,
        { request: { account: lensAccount.address } },
        undefined,
        { accessToken: onboardingTokens.accessToken },
    );
    if (!('accessToken' in ownerSession)) {
        throw new Error(ownerSession.reason);
    }

    // 6. create firefly account
    const lensProfile: Profile = {
        ...formatLensProfileV3(lensAccount),
        displayName: profile.displayName || '',
        handle: profile.handle || '',
        pfp: profile.pfp || getStampAvatarByProfileId(Source.Lens, lensAccount.address),
        bio: profile.bio || '',
    };
    const now = Date.now();
    const lensSession = new LensSession(
        lensProfile.profileId,
        ownerSession.accessToken,
        now,
        now + SEVEN_DAYS,
        ownerSession.refreshToken,
        ownerAddress,
        ownerSession.idToken,
    );
    const fireflyAccount = {
        profile: lensProfile,
        origin: 'signup',
        session: lensSession,
        fireflySession: fireflySessionHolder.session ?? undefined,
    } satisfies Account;

    // 7. report account to neo4j
    await runInSafeAsync(() => reportLensAccount(fireflyAccount, AbortSignal.timeout(60 * 1000)));

    return fireflyAccount;
}
