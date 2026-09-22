import { NetworkType } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { createWagmiPublicClient } from '@dimensiondev/web3/actions/createWagmiPublicClient';
import { EthereumSchemaType } from '@dimensiondev/web3/enums';
import { toFixed, ZERO } from '@dimensiondev/web3/numbers';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import { useQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import type { Address } from 'viem';

import RED_PACKET_ABI from '#/abis/RedPacket.json' with { type: 'json' };
import { useChainContext } from '#/hooks/useChainContext.js';
import { getEvmNativeTokenAddress } from '#/providers/ethereum/getNativeTokenAddress.js';
import { getRedPacketContractAddress } from '#/providers/ethereum/getRedPacketContract.js';
import { createRedPacketParams } from '#/providers/ethereum/red-packet/createRedPacketParams.js';
import type { CreateRedPacketContext } from '#/providers/ethereum/red-packet/types.js';

export function useEthereumDefaultGas(context: CreateRedPacketContext, enabled = true) {
    const { account, chainId } = useChainContext({
        account: context.creator,
    });

    return useQuery({
        enabled,
        queryKey: ['red-packet', 'create-gas', chainId, account, JSON.stringify(context), enabled],
        queryFn: async () => {
            if (context.networkType === NetworkType.Solana) return ZERO;

            const { total, token } = context;
            if (!token) return ZERO;

            const NATIVE_TOKEN_ADDRESS = getEvmNativeTokenAddress(chainId);
            const tokenAddress = token.schema === EthereumSchemaType.Native ? NATIVE_TOKEN_ADDRESS : token.address;
            if (!tokenAddress) return ZERO;

            const params = await createRedPacketParams(context);
            if (!params) return ZERO;

            const value = toFixed(params.params.token?.schema === EthereumSchemaType.Native ? total : 0);
            const client = createWagmiPublicClient(chainId, resolvePublicRpcUrl(chainId));
            const result = await runInSafeAsync(
                async () => {
                    return client.estimateContractGas({
                        abi: RED_PACKET_ABI,
                        address: getRedPacketContractAddress(chainId),
                        functionName: 'create_red_packet',
                        args: [
                            params.methodParams.publicKey,
                            params.methodParams.shares,
                            params.methodParams.isRandom,
                            params.methodParams.duration,
                            params.methodParams.seed,
                            params.methodParams.message,
                            params.methodParams.name,
                            params.methodParams.tokenType,
                            params.methodParams.tokenAddress,
                            params.methodParams.total,
                        ],
                        value: BigInt(value),
                        account: account as Address,
                    });
                },
                {
                    onError: (error) =>
                        captureException(ExceptionId.RUNTIME_ERROR, error, {
                            handler: 'useEthereumDefaultGas',
                            op: 'estimateContractGas',
                            chainId,
                        }),
                },
            );

            return result ? new BigNumber(result.toString()) : ZERO;
        },
    });
}
