import { Source } from '@dimensiondev/enums';
import { AuthenticationError, NotImplementedError } from '@dimensiondev/utils/error';
import { memoizePromiseWithTime } from '@dimensiondev/utils/memoizePromise';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { sendCustomEip712Transaction } from '@dimensiondev/web3/actions/sendCustomEip712Transaction';
import { waitForEthereumTransaction } from '@dimensiondev/web3/actions/waitForEthereumTransaction';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { first, sumBy } from 'lodash-es';
import { createPublicClient, getAddress, http } from 'viem';
import { lens } from 'viem/chains';
import { getAccount } from 'wagmi/actions';

import { loadWagmiClient } from '#/configs/wagmiClientLoader.js';
import { WalletAddressMismatchError } from '#/constants/error.js';
import { SetQueryDataForVote } from '#/decorators/SetQueryDataForVote.js';
import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { getPrivyEvmAddress } from '#/helpers/getPrivyEvmAddress.js';
import { getWalletClientRequired } from '#/helpers/getWalletClientRequired.js';
import { getPollDurationSeconds } from '#/helpers/polls.js';
import { withSkipWalletAuth } from '#/helpers/withSkipWalletAuth.js';
import { commitPoll } from '#/providers/firefly/poll/commitPoll.js';
import { ensureLensResultSync } from '#/providers/lens/ensureLensResultSync.js';
import { isLensOwnerOrManager } from '#/providers/lens/isLensOwnerOrManager.js';
import { lensSessionClientHolder } from '#/providers/lens/LensSessionClientHolder.js';
import { resolvePollWalletType } from '#/providers/lens/resolvePollWalletType.js';
import { vote } from '#/providers/orb/vote.js';
import type { CompositePoll, Poll, PollOption, Provider, VoteResponseData } from '#/providers/types/Poll.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

const getWalletTypeToVote = memoizePromiseWithTime(
    async (profile: Profile, address: string, privyAddress: string | null, lensSigner: string | null) => {
        const currentIsManager = await isLensOwnerOrManager(address, profile);
        return resolvePollWalletType({
            currentIsManager: !!currentIsManager,
            lensSigner,
            privyAddress,
        });
    },
    (profile: Profile, address: string, privyAddress: string | null, lensSigner: string | null) =>
        [
            profile.profileId,
            address.toLowerCase(),
            privyAddress ? privyAddress.toLowerCase() : '-',
            lensSigner ? lensSigner.toLowerCase() : '-',
        ].join('_'),
    { cacheTime: 60 * 5 }, // 5 minutes
);

@SetQueryDataForVote(Source.Lens)
class LensPoll implements Provider {
    async createPoll(poll: CompositePoll, text = ''): Promise<Poll> {
        return {
            id: poll.pollIds?.Lens || (await commitPoll(poll, text)),
            options: poll.options,
            durationSeconds: getPollDurationSeconds(poll.duration),
            source: Source.Lens,
            type: poll.type,
            strategies: poll.strategies,
            multiple_count: poll.multiple_count,
        };
    }

    async vote({
        postId,
        options,
        allOptions,
    }: {
        postId: string;
        pollId: string;
        frameUrl: string;
        options: PollOption[];
        allOptions?: PollOption[];
    }): Promise<VoteResponseData> {
        return withSkipWalletAuth(async () => {
            const currentProfile = getCurrentProfileFromStorage(Source.Lens) as Profile;
            if (!currentProfile?.profileId) throw new AuthenticationError('No profile found, please login first.');

            // Loaded on demand: voting on a Lens poll requires a connected wallet,
            // so the heavy wagmi config and the Privy wallet client stay out of
            // the feed chunks that render poll cards.
            const [{ wagmiConfig }, { createPrivyWalletClient }] = await Promise.all([
                loadWagmiClient(),
                import('#/helpers/createPrivyWalletClient.js'),
            ]);

            const privyEvm = await getPrivyEvmAddress();
            const { connector } = getAccount(wagmiConfig);
            if (!connector) throw new Error('Wallet not connected');
            const [currentAddress] = await connector.getAccounts();
            if (!currentAddress) throw new Error('Wallet not connected');

            const user = ensureLensResultSync(lensSessionClientHolder.sessionClient.getAuthenticatedUser());
            const walletType = await runInSafeAsync(() =>
                getWalletTypeToVote(currentProfile, currentAddress, privyEvm, user?.signer ?? null),
            );
            if (!walletType) {
                throw new WalletAddressMismatchError();
            }

            const result = await vote(
                postId,
                options.map((x) => +x.id),
            );
            const firstTransaction = first(result.transactions);
            if (!firstTransaction) {
                throw new Error('No transaction found.');
            }

            const isPrivy = walletType === 'privy';
            const accountForTx = isPrivy ? privyEvm : currentAddress;
            if (!accountForTx) throw new Error('Wallet not connected');
            const transactionAccount = getAddress(accountForTx);
            // Use silent Privy client whenever the signing address is the Firefly wallet
            const useSilentPrivy = !!privyEvm && !!accountForTx && isSameEthereumAddress(accountForTx, privyEvm);
            const txClient = useSilentPrivy
                ? await createPrivyWalletClient({ chainId: lens.id })
                : await getWalletClientRequired(wagmiConfig, { chainId: lens.id });

            for (const transaction of result.transactions) {
                const publicClient = createPublicClient({ chain: lens, transport: http(transaction.RPC) });
                const nonce =
                    transaction.nonce ??
                    (await publicClient.getTransactionCount({ address: transactionAccount, blockTag: 'pending' }));
                const options = {
                    account: transactionAccount,
                    data: transaction.data,
                    gas: BigInt(transaction.gasLimit),
                    gasPerPubdata: BigInt(transaction.gasPerPubdata),
                    maxFeePerGas: BigInt(transaction.maxFeePerGas),
                    maxPriorityFeePerGas: BigInt(transaction.maxPriorityFeePerGas),
                    nonce,
                    paymaster: transaction.paymaster,
                    paymasterInput: transaction.paymasterInput,
                    to: transaction.to,
                    value: BigInt(transaction.amount),
                };

                const hash = await sendCustomEip712Transaction(wagmiConfig, lens.id, options, {
                    client: txClient,
                    rpcUrl: transaction.RPC,
                    skipPrepare: true,
                });
                await waitForEthereumTransaction(wagmiConfig, transaction.chainId, hash);
            }

            if (allOptions?.length) {
                const selectedIds = options.map((option) => option.id);
                const voteCount = sumBy(allOptions, (x) => x.votes || 0) + options.length;
                return {
                    is_success: true,
                    choice_detail: allOptions.map((option) => {
                        const isSelected = selectedIds.includes(option.id);
                        const votes = isSelected ? (option.votes || 0) + 1 : option.votes || 0;
                        return {
                            id: +option.id,
                            name: option.label,
                            count: votes,
                            is_select: isSelected,
                            percent: (votes / voteCount) * 100,
                        };
                    }),
                };
            }

            return {
                is_success: true,
                choice_detail: options.map((option) => ({
                    id: +option.id,
                    name: option.label,
                    count: (option.votes || 0) + 1,
                    is_select: true,
                    percent: null,
                })),
            };
        });
    }

    getPollById(pollId: string): Promise<Poll> {
        throw new NotImplementedError();
    }
}

export const LensPollProvider = new LensPoll();
