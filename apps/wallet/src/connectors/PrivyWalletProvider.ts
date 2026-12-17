import { normalizeError } from '@dimensiondev/exception-tracker';
import { UserRejectionError } from '@dimensiondev/utils/error';
import { unreachable } from '@dimensiondev/utils/unreachable';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import { compact } from 'lodash-es';
import { type Address, type Chain, createPublicClient, type Hash, type Hex, http, isHex } from 'viem';

import { reviewSignRequest } from '#/components/SignRequestReview/SignRequestReviewModal.js';
import { HostTransactionReviewModal } from '#/components/TokenApproveFlow/HostTransactionReviewModal.js';
import { TokenApproveFlowModal } from '#/components/TokenApproveFlow/TokenApproveFlowModal.js';
import { EVM_PROVIDER_RPC_ERROR_CODES, EvmProviderRpcError } from '#/constants/error.js';
import { isChainIdMismatch, parseEvmChainId } from '#/helpers/evm/parseEvmChainId.js';
import { tryParseErc20ApproveSession, tryParseTokenApprovalTypedData } from '#/helpers/evm/tokenApprovalSession.js';
import {
    parseSponsorableHostTransaction,
    shouldDeferToHostTransactionReview,
} from '#/helpers/freeGas/hostSponsoredTransaction.js';
import { tryFreeGasTransaction } from '#/helpers/freeGas/tryFreeGasTransaction.js';
import {
    summarizeEvmTransaction,
    summarizePersonalSignMessage,
    summarizeTypedData,
} from '#/helpers/signRequestSummary.js';
import { withPinCodeCheck } from '#/helpers/withPinCodeCheck.js';
import { BrowserEventEmitter } from '#/lib/EventEmitter.js';
import { logger } from '#/lib/Logger.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';
import type { EvmTransaction } from '#/providers/types/Privy.js';
import { chainIdAtom, evmRpcRequestContextAtom, evmWalletAddressAtom } from '#/store/embeddedWallets.js';
import { store } from '#/store/index.js';
import { getPrivyWalletApi } from '#/store/privyWalletApiAtom.js';

type RpcMethod =
    | 'eth_requestAccounts'
    | 'eth_accounts'
    | 'personal_sign'
    | 'eth_sendTransaction'
    | 'eth_signTypedData_v4'
    | 'eth_chainId'
    | 'wallet_switchEthereumChain';
type RpcResponse<M extends RpcMethod> = M extends 'eth_requestAccounts' | 'eth_accounts'
    ? Address[]
    : M extends 'personal_sign'
      ? Hash
      : M extends 'eth_sendTransaction'
        ? Hash
        : M extends 'eth_signTypedData_v4'
          ? Hash
          : M extends 'eth_chainId'
            ? string
            : M extends 'wallet_switchEthereumChain'
              ? null
              : never;

export class PrivyWalletProvider extends BrowserEventEmitter {
    private address: string | null = null;
    private chains: readonly Chain[] | null = null;
    private publicClients = new Map<number, ReturnType<typeof createPublicClient>>();
    // Serializes the nonce-resolve + send segment so back-to-back sends don't
    // resolve the same pending nonce before the first transaction is submitted.
    private sendQueue: Promise<unknown> = Promise.resolve();

    constructor() {
        super();

        store.sub(chainIdAtom, () => {
            const currentAtomChainId = store.get(chainIdAtom);
            const hexChainId = `0x${currentAtomChainId.toString(16)}`;
            this.emit('chainChanged', hexChainId);
        });
    }

    // Wired by createPrivyWalletConnector once the wagmi adapter exists; passing
    // the chain list in at runtime avoids a connectors → configs import cycle.
    attachWagmiChains(chains: readonly Chain[]): void {
        this.chains = chains;
    }

    private getPublicClientFor(chainId: number) {
        let client = this.publicClients.get(chainId);
        if (!client) {
            const chain = this.chains?.find((c) => c.id === chainId);
            if (!chain) return undefined;

            client = createPublicClient({ chain, transport: http(resolvePublicRpcUrl(chainId)) });
            this.publicClients.set(chainId, client);
        }
        return client;
    }

    // Resolving the nonce client-side (from pending state) avoids Privy relay
    // auto-fill races with in-flight transactions. Fail-open: when the lookup is
    // unavailable the nonce is omitted and the backend/relay resolves it.
    private async resolvePendingNonce(address: string, chainId: number): Promise<number | undefined> {
        if (!address) return undefined;

        try {
            const client = this.getPublicClientFor(chainId);
            if (!client) return undefined;

            return await client.getTransactionCount({ address: address as Address, blockTag: 'pending' });
        } catch (error) {
            logger.error('resolvePendingNonce failed', error);
            return undefined;
        }
    }

    // Gas-sponsored submission for host-relayed transactions. Runs only after the
    // approval review; transfers and red packets get their own confirmation here, so
    // nothing reaches the relay without the user seeing it.
    private async trySponsoredHostTransaction(
        rawTx: { from?: string; to?: string; value?: string; data?: string },
        context: { walletAddress: string; chainId: number; requestOrigin?: string },
    ): Promise<Hash | undefined> {
        const sponsorable = parseSponsorableHostTransaction(rawTx, context.walletAddress);
        if (!sponsorable) return undefined;
        const { txType, data, from, to } = sponsorable;

        if (txType !== FreeGasTxType.TokenApprove) {
            const confirmed = await HostTransactionReviewModal.call({
                txType,
                walletAddress: context.walletAddress,
                chainId: context.chainId,
                requestOrigin: context.requestOrigin,
                to,
                data,
                value: rawTx.value,
            });
            if (!confirmed) throw new UserRejectionError('User rejected transaction');
        }

        // Only fall back when tryFreeGasTransaction confirms the relay did not broadcast;
        // thrown errors (including timeouts and ambiguous failures) must stop the send
        // rather than re-submitting as a paid EOA transaction under a separate nonce space.
        const result = await tryFreeGasTransaction({
            chainId: context.chainId,
            txType,
            from,
            to,
            data,
            value: rawTx.value,
        });
        return result.type === 'free-gas' ? (result.hash as Hash) : undefined;
    }

    async request<M extends RpcMethod>({
        method,
        params,
    }: {
        method: M;
        params?: object | unknown[];
    }): Promise<RpcResponse<M>> {
        switch (method) {
            case 'eth_requestAccounts':
            case 'eth_accounts':
                if (!this.address) {
                    const address = store.get(evmWalletAddressAtom);
                    this.address = address;
                }
                return compact([this.address]) as RpcResponse<M>;

            case 'personal_sign': {
                if (!params || !Array.isArray(params) || params.length === 0) {
                    throw new Error('Invalid parameters for personal_sign');
                }

                await reviewSignRequest(
                    summarizePersonalSignMessage(String(params[0]), store.get(chainIdAtom)),
                    store.get(evmRpcRequestContextAtom)?.requestOrigin,
                );

                return withPinCodeCheck(async (pinCode) => {
                    const signature = await getPrivyWalletApi().personalSign({
                        message: params[0] as string,
                        encoding: isHex(params[0]) ? 'hex' : 'utf-8',
                        privy_code_hash: pinCode,
                    });
                    return signature.signature as RpcResponse<M>;
                });
            }

            case 'eth_sendTransaction': {
                if (!Array.isArray(params) || !params[0] || typeof params[0] !== 'object') {
                    throw new Error('Invalid parameters for eth_sendTransaction');
                }
                const rawTx = params[0] as Record<string, unknown> & {
                    from?: string;
                    to?: string;
                    value?: string;
                    data?: string;
                    gasLimit?: string;
                    gas?: string;
                    gasPrice?: string;
                    type?: string | number;
                };
                const dataHex = typeof rawTx.data === 'string' ? (rawTx.data as Hex) : undefined;
                const approvalSession = tryParseErc20ApproveSession(rawTx.to, dataHex);
                const walletAddress = store.get(evmWalletAddressAtom) ?? '';
                const chainId = store.get(chainIdAtom);
                if (isChainIdMismatch(rawTx.chainId, chainId)) {
                    throw new EvmProviderRpcError(
                        `Transaction targets chain ${parseEvmChainId(rawTx.chainId)} but the wallet is connected to chain ${chainId}`,
                        EVM_PROVIDER_RPC_ERROR_CODES.ChainDisconnected,
                    );
                }
                const hostRequest = store.get(evmRpcRequestContextAtom);
                const requestOrigin = hostRequest?.requestOrigin;
                if (approvalSession && walletAddress) {
                    const ui = await TokenApproveFlowModal.call({
                        session: approvalSession,
                        walletAddress,
                        chainId,
                        requestOrigin,
                        txBase: rawTx,
                    });
                    if (!ui.accepted) throw new UserRejectionError('User rejected token approval');
                    if (ui.kind === 'erc20Approve') {
                        rawTx.data = ui.calldata;
                    }
                } else if (
                    !(hostRequest && walletAddress && shouldDeferToHostTransactionReview(rawTx, walletAddress))
                ) {
                    // Host transfers and red packets are confirmed once, with decoded
                    // content, by trySponsoredHostTransaction below.
                    await reviewSignRequest(summarizeEvmTransaction(rawTx, chainId), requestOrigin);
                }

                if (hostRequest && walletAddress) {
                    const sponsoredHash = await this.trySponsoredHostTransaction(rawTx, {
                        walletAddress,
                        chainId,
                        requestOrigin,
                    });
                    if (sponsoredHash) return sponsoredHash as RpcResponse<M>;
                }

                try {
                    const txType: 0 | 1 | 2 | 4 | undefined =
                        typeof rawTx.type === 'string' && isHex(rawTx.type)
                            ? (parseInt(rawTx.type, 16) as 0 | 1 | 2 | 4)
                            : typeof rawTx.type === 'number'
                              ? (rawTx.type as 0 | 1 | 2 | 4)
                              : undefined;

                    const transaction: EvmTransaction = {
                        from: String(rawTx.from ?? walletAddress),
                        to: String(rawTx.to ?? ''),
                        value: rawTx.value ? String(rawTx.value) : undefined,
                        data: rawTx.data ? String(rawTx.data) : undefined,
                        gas_limit: rawTx.gas ? String(rawTx.gas) : undefined,
                        gasPrice: rawTx.gasPrice ? String(rawTx.gasPrice) : undefined,
                        type: txType,
                        chain_id: chainId.toString(),
                    };

                    return await withPinCodeCheck(async (pinCode) => {
                        // Resolve inside the pin check so the lookup happens right
                        // before the send, not before a possibly-slow pin modal.
                        const send = this.sendQueue.then(async () => {
                            const nonce = await this.resolvePendingNonce(walletAddress, chainId);
                            const result = await getPrivyWalletApi().sendEvmTransaction({
                                transaction: nonce === undefined ? transaction : { ...transaction, nonce },
                                privy_code_hash: pinCode,
                            });
                            return result.hash as RpcResponse<M>;
                        });
                        // Keep the queue usable after a failed send.
                        this.sendQueue = send.catch(() => undefined);

                        return send;
                    });
                } catch (error) {
                    // Relay/backend failures keep their original message (and any
                    // UserRejectionError passes through unchanged) so callers can
                    // classify them instead of seeing a blanket "user rejected".
                    throw normalizeError(error);
                }
            }

            case 'eth_signTypedData_v4': {
                if (!Array.isArray(params) || !params[1] || typeof params[1] !== 'string') {
                    throw new Error('Invalid parameters for eth_signTypedData_v4');
                }
                let typedDataJson = params[1] as string;
                const typedSession = tryParseTokenApprovalTypedData(typedDataJson);
                const walletAddress = store.get(evmWalletAddressAtom) ?? '';
                const chainId = store.get(chainIdAtom);
                const requestOrigin = store.get(evmRpcRequestContextAtom)?.requestOrigin;
                // A permit is bound to the token's chain through `domain.chainId`; reviewing
                // it against another chain would show the wrong network and gas.
                if (typedSession?.chainId !== undefined && typedSession.chainId !== chainId) {
                    throw new EvmProviderRpcError(
                        `Typed data is bound to chain ${typedSession.chainId} but the wallet is connected to chain ${chainId}`,
                        EVM_PROVIDER_RPC_ERROR_CODES.ChainDisconnected,
                    );
                }
                if (typedSession && walletAddress) {
                    const ui = await TokenApproveFlowModal.call({
                        session: typedSession,
                        walletAddress,
                        chainId,
                        requestOrigin,
                    });
                    if (!ui.accepted) throw new UserRejectionError('User rejected token approval');
                    if (ui.kind === 'eip2612Permit' || ui.kind === 'permit2Single') {
                        typedDataJson = ui.typedDataJson;
                    }
                } else {
                    const typedSummary = summarizeTypedData(typedDataJson, chainId);
                    if (!typedSummary) throw new Error('Invalid parameters for eth_signTypedData_v4');
                    await reviewSignRequest(typedSummary, requestOrigin);
                }

                return withPinCodeCheck(async (pinCode) => {
                    const typedSig = await getPrivyWalletApi().signEip712TypedData({
                        json_str: typedDataJson,
                        privy_code_hash: pinCode,
                    });
                    return typedSig.signature as RpcResponse<M>;
                });
            }
            case 'eth_chainId': {
                const chainId = store.get(chainIdAtom);
                return `0x${chainId.toString(16)}` as RpcResponse<M>;
            }
            case 'wallet_switchEthereumChain': {
                if (Array.isArray(params) && params[0] && 'chainId' in params[0] && isHex(params[0].chainId)) {
                    const targetChainIdHex = params[0].chainId;
                    const newChainId = parseInt(targetChainIdHex, 16);
                    if (!this.chains?.some((chain) => chain.id === newChainId)) {
                        throw new EvmProviderRpcError(
                            `Unrecognized chain ID ${targetChainIdHex}`,
                            EVM_PROVIDER_RPC_ERROR_CODES.UnrecognizedChain,
                        );
                    }
                    store.set(chainIdAtom, newChainId);
                }
                return null as RpcResponse<M>;
            }
            default:
                unreachable(method);
        }
    }
}
