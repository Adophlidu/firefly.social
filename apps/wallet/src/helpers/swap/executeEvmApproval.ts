import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { delay } from '@dimensiondev/utils/delay';
import { estimateSwapGas } from '@dimensiondev/web3/actions/estimateSwapGas';
import { waitForEthereumTransaction } from '@dimensiondev/web3/actions/waitForEthereumTransaction';
import type { ChainId } from '@dimensiondev/web3/chains/eth';
import { rightShift } from '@dimensiondev/web3/numbers';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { isNativeTokenAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import BigNumber from 'bignumber.js';
import { type Address, encodeFunctionData, erc20Abi, type Hex, toHex } from 'viem';
import { readContract, sendTransaction } from 'wagmi/actions';

import { config } from '#/configs/wagmiClient.js';
import { TransactionStatusUncertainError } from '#/constants/error.js';
import { tryParseErc20ApproveFromCalldata } from '#/helpers/evm/tokenApprovalSession.js';
import { type TryFreeGasResult, tryFreeGasTransaction } from '#/helpers/freeGas/tryFreeGasTransaction.js';
import { logger } from '#/lib/Logger.js';
import type { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

interface ExecuteEvmApprovalParams {
    endpoint: SwapEndpoint;
    fromToken: SwapToken;
    fromAmount: string;
    chainId: number;
    walletAddress: string;
    routerAddress: string;
    connector?: (typeof config.connectors)[number];
    requestHostEvmRpc?: (args: {
        method: string;
        params?: unknown[] | object;
        walletAddress?: string;
    }) => Promise<unknown>;
    isCrossChain?: boolean;
    toChainId?: number;
    toTokenAddress?: string;
    slippage?: string;
    recipientAddress?: string;
    isStockSwap?: boolean;
}

// OKX Token Approval contracts are independent from the intent verifying contract.
// Fail closed because an exact allowance to an arbitrary spender can still be stolen.
const TRUSTED_STOCK_APPROVAL_SPENDERS: Readonly<Record<number, ReadonlySet<string>>> = {
    1: new Set(['0x40aa958dd87fc8305b97f2ba922cddca374bcd7f']),
    56: new Set(['0x2c34a2fb1d0b4f55de51e1d0bdefaddce6b7cdd6']),
    4663: new Set(['0x42170295f1173c9e5874ea9d00c6d137e1a4f53d']),
    42161: new Set(['0x70cbb871e8f30fc8ce23609e9e0ea87b6b222f58']),
};

function assertTrustedStockApprovalSpender(chainId: number, spenderAddress: string) {
    if (!TRUSTED_STOCK_APPROVAL_SPENDERS[chainId]?.has(spenderAddress.toLowerCase())) {
        throw new Error('Untrusted stock approval spender');
    }
}

export function encodeExactStockApproval(spenderAddress: Address, amount: bigint): Hex {
    return encodeFunctionData({
        abi: erc20Abi,
        functionName: 'approve',
        args: [spenderAddress, amount],
    });
}

/**
 * The aggregator's approval calldata is never submitted verbatim: it must decode as
 * an ERC-20 approve of at most the swap amount to the spender it declared, and the
 * wallet then re-encodes the exact swap amount for that spender itself.
 */
export function buildVerifiedApprovalCalldata(input: {
    calldata: string | undefined;
    expectedSpender: string;
    amount: bigint;
}): Hex {
    const decoded = tryParseErc20ApproveFromCalldata(input.calldata as Hex | undefined);
    if (!decoded) throw new Error('Token approval calldata is not an ERC-20 approve');
    if (!isSameEthereumAddress(decoded.spender, input.expectedSpender)) {
        throw new Error('Token approval spender does not match the swap contract');
    }
    if (decoded.amount > input.amount) throw new Error('Token approval amount exceeds the swap amount');
    return encodeExactStockApproval(input.expectedSpender as Address, input.amount);
}

const APPROVAL_RECOVERY_POLL_INTERVAL_MS = 1500;
const APPROVAL_RECOVERY_POLL_MAX_ATTEMPTS = 20;

async function waitForErc20Allowance({
    chainId,
    tokenAddress,
    owner,
    spender,
    requiredAmount,
    interval = APPROVAL_RECOVERY_POLL_INTERVAL_MS,
    times = APPROVAL_RECOVERY_POLL_MAX_ATTEMPTS,
}: {
    chainId: number;
    tokenAddress: Address;
    owner: Address;
    spender: Address;
    requiredAmount: bigint;
    interval?: number;
    times?: number;
}): Promise<boolean> {
    for (let attempt = 1; attempt <= times; attempt += 1) {
        const allowance = await readContract(config, {
            chainId: chainId as ChainId,
            address: tokenAddress,
            abi: erc20Abi,
            functionName: 'allowance',
            args: [owner, spender],
        }).catch(() => null);
        if (allowance !== null && (allowance as bigint) >= requiredAmount) return true;
        if (attempt < times) await delay(interval);
    }

    return false;
}

export async function executeEvmApproval(params: ExecuteEvmApprovalParams): Promise<void> {
    const {
        endpoint,
        fromToken,
        fromAmount,
        chainId,
        walletAddress,
        connector,
        requestHostEvmRpc,
        toChainId,
        toTokenAddress,
        slippage,
        recipientAddress,
        isStockSwap = false,
    } = params;
    const amountInSmallest = rightShift(fromAmount, fromToken.decimals).toFixed(0, BigNumber.ROUND_DOWN);

    if (isNativeTokenAddress(fromToken.address)) return;

    const approveTxData = isStockSwap
        ? await endpoint.getStockApproveTransaction({
              chainId,
              tokenContractAddress: fromToken.address,
              approveAmount: amountInSmallest,
          })
        : await endpoint.getCrossChainApproveTransaction({
              fromTokenAddress: fromToken.address,
              toTokenAddress: toTokenAddress!,
              amount: fromAmount,
              fromChainId: chainId,
              toChainId: toChainId!,
              fromDecimals: fromToken.decimals,
              slippage,
              userWalletAddress: walletAddress,
              recipientWalletAddress: recipientAddress,
          });
    if (isStockSwap && (!approveTxData?.dexContractAddress || !approveTxData.data)) {
        throw new Error('Failed to create token approval');
    }
    const spenderAddress: string = approveTxData?.dexContractAddress ?? '';
    if (isStockSwap) assertTrustedStockApprovalSpender(chainId, spenderAddress);

    const needsApproval = fromToken.address && walletAddress && spenderAddress;
    if (!needsApproval) return;

    // Check allowance on-chain
    const allowance = await readContract(config, {
        chainId: chainId as ChainId,
        address: fromToken.address as Address,
        abi: erc20Abi,
        functionName: 'allowance',
        args: [walletAddress as Address, spenderAddress as Address],
    });

    const allowanceBigInt = allowance as bigint;
    const amountBigInt = BigInt(amountInSmallest);
    logger.info('Checking token allowance', {
        token: fromToken.symbol,
        allowance: allowanceBigInt.toString(),
        amount: amountBigInt.toString(),
    });

    if (allowanceBigInt >= amountBigInt) return;

    if (!approveTxData) return;

    const approveTo = fromToken.address as Address;
    // The service identifies the spender, but the wallet constructs the exact ERC-20
    // call locally so backend calldata cannot alter the spender or amount.
    const approveData = isStockSwap
        ? encodeExactStockApproval(spenderAddress as Address, amountBigInt)
        : buildVerifiedApprovalCalldata({
              calldata: approveTxData.data,
              expectedSpender: spenderAddress,
              amount: amountBigInt,
          });
    const approveGasPrice = isStockSwap ? undefined : approveTxData.gasPrice;
    const approveValue = BigInt(0);
    const approveGasLimit = approveTxData.gasLimit
        ? BigInt(approveTxData.gasLimit)
        : await estimateSwapGas(config, {
              chainId,
              to: approveTo,
              data: approveData,
              value: approveValue,
              account: walletAddress as Address,
          });

    // Free gas is relayed through the embedded wallet: the backend matches tx.from
    // against the session's Privy wallet and rejects any other signer ("Invalid
    // wallet"). External wallets and host signers pay their own gas.
    const isEmbeddedSigner = connector?.id === PRIVY_CONNECTOR_ID;
    let freeGasResult: TryFreeGasResult;
    if (isEmbeddedSigner) {
        try {
            freeGasResult = await tryFreeGasTransaction({
                chainId,
                txType: FreeGasTxType.TokenApprove,
                from: walletAddress as Address,
                to: approveTo,
                data: approveData,
            });
        } catch (error) {
            if (
                TransactionStatusUncertainError.is(error) &&
                (await waitForErc20Allowance({
                    chainId,
                    tokenAddress: approveTo,
                    owner: walletAddress as Address,
                    spender: spenderAddress as Address,
                    requiredAmount: amountBigInt,
                }))
            ) {
                return;
            }
            throw error;
        }
    } else {
        freeGasResult = { type: 'fallback' };
    }

    let approveHash: Hex;
    if (freeGasResult.type === 'free-gas') {
        approveHash = freeGasResult.hash as Hex;
    } else if (connector) {
        approveHash = await sendTransaction(config, {
            chainId: chainId as ChainId,
            connector,
            account: walletAddress as Address,
            to: approveTo,
            data: approveData,
            value: approveValue,
            gas: approveGasLimit,
            ...(approveGasPrice ? { gasPrice: BigInt(approveGasPrice) } : {}),
        });
    } else if (requestHostEvmRpc) {
        approveHash = (await requestHostEvmRpc({
            method: 'eth_sendTransaction',
            walletAddress,
            params: [
                {
                    from: walletAddress,
                    to: approveTo,
                    data: approveData,
                    value: toHex(approveValue),
                    gas: toHex(approveGasLimit),
                    chainId: toHex(chainId),
                    ...(approveGasPrice ? { gasPrice: toHex(BigInt(approveGasPrice)) } : {}),
                },
            ],
        })) as Hex;
    } else {
        throw new Error('Selected EVM wallet is not available for approval signing');
    }

    await waitForEthereumTransaction(config, chainId, approveHash);
}
