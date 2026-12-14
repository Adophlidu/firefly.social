import { web3 } from '@coral-xyz/anchor';
import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import {
    decodePerpsFavoriteChanged,
    decodePerpsIntent,
    decodePerpsPageMarketChanged,
    IframeBridgeMethod,
    iframeBridgeProvider,
    type IframeBridgeRequestArguments,
    type IframeBridgeResponseResult,
    SolanaMethod,
    type SolanaRequestArguments,
    type SolanaResponse,
} from '@dimensiondev/iframe-bridge';
import type { PerpsWalletClient } from '@dimensiondev/perps-core';
import { delay } from '@dimensiondev/utils/delay';
import { NotImplementedError } from '@dimensiondev/utils/error';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';
import { unreachable } from '@dimensiondev/utils/unreachable';
import { solana } from '@dimensiondev/web3/chains/sol';
import { isVersionedTransaction } from '@solana/wallet-adapter-base';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { getWalletClient } from '@wagmi/core';
import bs58 from 'bs58';
import { useSetAtom } from 'jotai';
import { memo, useEffect, useRef } from 'react';
import { type Address, isAddress, isHex, toHex } from 'viem';
import { useConnectors, useSignMessage } from 'wagmi';

import { executePerpsModifyOrder } from '#/components/Perps/executePerpsModifyOrder.js';
import { queryClient } from '#/configs/queryClient.js';
import { config } from '#/configs/wagmiClient.js';
import { privySolanaProvider } from '#/connectors/PrivySolanaWalletAdapter.js';
import { publishPerpsFavoriteState } from '#/helpers/perpsFavoriteSync.js';
import { publishPerpsMutation, publishPerpsMutationStarted } from '#/helpers/perpsMutation.js';
import { publishPerpsPageMarket } from '#/helpers/perpsPageMarketSync.js';
import { beginHostRequest } from '#/helpers/pinCodeSkipScope.js';
import { resolveEvmConnector } from '#/helpers/resolveEvmConnector.js';
import {
    signAndBroadcastSolanaTransaction,
    signAndBroadcastSolanaTransactions,
} from '#/helpers/signAndBroadcastSolanaTransaction.js';
import { requestPinCodeHash } from '#/helpers/withPinCodeCheck.js';
import { usePrivyWallet } from '#/hooks/usePrivyWallet.js';
import { useWaitForPrivyLogin } from '#/hooks/useWaitForPrivyLogin.js';
import { logger } from '#/lib/Logger.js';
import { evmRpcRequestContextAtom, showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { store } from '#/store/index.js';

type FireflyWalletEvmRpcRequest = IframeBridgeRequestArguments[IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC];

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Privy's send flow falls back to mainnet when the tx omits chainId, even after a successful switch.
function withTransactionChainId(
    args: FireflyWalletEvmRpcRequest,
    chainId: number | undefined,
): FireflyWalletEvmRpcRequest {
    if (args.method !== 'eth_sendTransaction' || !chainId || !Array.isArray(args.params) || args.params.length === 0) {
        return args;
    }

    const [transaction, ...rest] = args.params;
    if (!isRecord(transaction) || 'chainId' in transaction) return args;

    return {
        ...args,
        params: [{ ...transaction, chainId: toHex(chainId) }, ...rest],
    };
}

export const FireflyWalletIframeBridge = memo(function IframeBridge() {
    const { evmAddress } = usePrivyWallet();
    const evmAddressRef = useRef(evmAddress);

    const { mutateAsync: signEthereumMessage } = useSignMessage();
    const connectors = useConnectors();
    const connectorsRef = useRef(connectors);
    const waitForPrivyLogin = useWaitForPrivyLogin();
    const setShowEmbeddedWalletUI = useSetAtom(showEmbeddedWalletUIAtom);
    const navigate = useNavigate();
    const router = useRouter();
    const pathnameRef = useRef(router.state.location.pathname);

    useEffect(() => {
        evmAddressRef.current = evmAddress;
    }, [evmAddress]);
    useEffect(() => {
        connectorsRef.current = connectors;
    }, [connectors]);
    useEffect(() => {
        pathnameRef.current = router.state.location.pathname;
    }, [router.state.location.pathname]);

    const handlersRef = useRef({
        navigate,
        setShowEmbeddedWalletUI,
        signEthereumMessage,
        waitForPrivyLogin,
    });

    useEffect(() => {
        handlersRef.current = {
            navigate,
            setShowEmbeddedWalletUI,
            signEthereumMessage,
            waitForPrivyLogin,
        };
    }, [navigate, setShowEmbeddedWalletUI, signEthereumMessage, waitForPrivyLogin]);

    useEffect(() => {
        if (!isRunningInIframe()) return;
        // Campaign pages are same-origin and can embed /wallet-iframe themselves. Without this
        // check their parent window is trusted as PARENT_SENDER_KIND and bypasses the host policy.
        if (window.parent !== window.top) {
            logger.warn('[FireflyWalletIframeBridge] Refusing bridge: wallet iframe is nested under a non-top parent.');
            return;
        }

        function ensureHomePage() {
            const currentPath = pathnameRef.current;
            if (currentPath !== '/') {
                handlersRef.current.navigate({ to: '/', replace: true });
            }
        }

        const allEvents: {
            [K in IframeBridgeMethod]: (
                params: IframeBridgeRequestArguments[K],
            ) => Promise<IframeBridgeResponseResult[K]>;
        } = {
            [IframeBridgeMethod.DM_REFRESH_LENS_SESSION]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.DM_REQUEST_TIP]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.DM_OPEN_PREVIEW_MEDIA]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.DM_GET_PROFILE_RELATION]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.DM_TOGGLE_FOLLOW]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.DM_TOGGLE_MUTE]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.MASKO_PLAY_ANIMATION]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.MASKO_SHOW_TEXT]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.CHAT_NOTIFICATION]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.CHAT_OPEN_PERPS_ORDER]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.COMPOSE]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.REPOST_TWITTER]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.FOLLOW_TWITTER]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.IS_TWITTER_LOGGED_IN]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.CHANGE_LANGUAGE]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.LOGIN]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.NAVIGATE]: async ({ path, replace }) => {
                const { navigate } = handlersRef.current;
                // Parse path and search params separately for TanStack Router
                const url = new URL(path, 'http://localhost');
                const pathname = url.pathname;
                const search = Object.fromEntries(url.searchParams.entries());
                if (replace) {
                    navigate({ to: pathname, search, replace: true });
                } else {
                    navigate({ to: pathname, search });
                }
            },
            [IframeBridgeMethod.OPEN_SIDEBAR]: async () => {
                // Host-only: the mobile nav drawer lives in apps/web.
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.ENQUEUE_MESSAGE]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.DOWNLOAD_APP]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.FIREFLY_WALLET_NOTIFY]: async ({ type, data }) => {
                if (type === 'PERPS_PAGE_MARKET_CHANGED') {
                    const pageMarket = decodePerpsPageMarketChanged(data);
                    if (!pageMarket.ok) throw new Error(pageMarket.error.message);
                    publishPerpsPageMarket(pageMarket.value);
                    return;
                }
                if (type !== 'PERPS_FAVORITE_CHANGED') throw new Error('Notification type is not supported');
                const decoded = decodePerpsFavoriteChanged(data);
                if (!decoded.ok) throw new Error(decoded.error.message);
                publishPerpsFavoriteState(decoded.value);
            },
            [IframeBridgeMethod.FIREFLY_WALLET_EXECUTE_PERPS_MODIFY_ORDER]: async ({ encodedIntent }) => {
                if (typeof encodedIntent !== 'string') throw new Error('The Perpetuals action is invalid.');
                const decoded = decodePerpsIntent(encodedIntent);
                if (!decoded.ok || decoded.value.kind !== 'modify-order') {
                    throw new Error(decoded.ok ? 'The Perpetuals action is not supported.' : decoded.error.message);
                }
                const intent = decoded.value;
                const requestId = crypto.randomUUID();
                // Host-relayed signing: never inside an in-wallet PIN skip scope.
                const endHostRequest = beginHostRequest();
                try {
                    await handlersRef.current.waitForPrivyLogin();
                    const address = evmAddressRef.current;
                    if (!address || !isAddress(address)) throw new Error('Wallet is unavailable.');
                    const connector = await resolveEvmConnector(address, PRIVY_CONNECTOR_ID);
                    if (!connector) throw new Error('Wallet is unavailable.');
                    const walletClient = await getWalletClient(config, { connector });
                    await publishPerpsMutationStarted({
                        requestId,
                        address,
                        operation: intent.kind,
                        coins: [intent.coin.replace(/-USDC$/, '')],
                    });
                    const orderNotifications = await executePerpsModifyOrder({
                        intent,
                        address,
                        walletClient: walletClient as PerpsWalletClient,
                    });
                    await publishPerpsMutation(intent.kind, 'success', {
                        requestId,
                        address,
                        orderNotifications,
                        coin: intent.coin,
                        orderId: intent.orderId,
                    });
                } catch (error) {
                    const message = error instanceof Error ? error.message : 'Action failed.';
                    await publishPerpsMutation(intent.kind, 'failed', {
                        requestId,
                        address: evmAddressRef.current ?? undefined,
                        coin: intent.coin,
                        orderId: intent.orderId,
                        message,
                    }).catch(() => undefined);
                    throw error;
                } finally {
                    endHostRequest();
                }
            },
            [IframeBridgeMethod.FIREFLY_WALLET_REFRESH]: async () => {
                await queryClient.invalidateQueries();
            },
            [IframeBridgeMethod.FIREFLY_WALLET_PERPS_ORDER_FORM]: async () => {
                // Host-only: the wallet reports its order form to the host, never the other way.
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.FIREFLY_WALLET_CONFETTI]: async () => {
                // Host-only: confetti is rendered by the host document so it can cover the full viewport.
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.FIREFLY_WALLET_GENERATE_SHARE_IMAGE]: async () => {
                // Host-only: the share image is rendered by the host (web) and requested from here.
                throw new NotImplementedError('Share image is generated by the host app');
            },
            [IframeBridgeMethod.FIREFLY_WALLET_READ_CLIPBOARD]: async () => {
                // Host-only: the clipboard prompt never appears for an iframe-initiated
                // read, so the wallet asks the host instead (FW-8248).
                throw new NotImplementedError('Clipboard is read by the host app');
            },
            [IframeBridgeMethod.FIREFLY_WALLET_REQUEST_PIN_CODE_HASH]: async ({ forceRequired }) => {
                // The host sends the Safe submission itself (a Cards pull or buyback) and only needs
                // the PIN hash; the status check runs on the synced Firefly session, not on Privy.
                const endHostRequest = beginHostRequest();
                try {
                    return await requestPinCodeHash(forceRequired);
                } finally {
                    endHostRequest();
                }
            },
            [IframeBridgeMethod.ENABLE_SYNC_SESSION]: async () => {
                // Coordinated by the host app; nothing to do inside the wallet iframe.
            },
            [IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE]: async ({ path, replace }) => {
                logger.debug('[IframeBridge.FIREFLY_WALLET_NAVIGATE]', { path, replace });
                const { navigate } = handlersRef.current;
                // Parse path and search params separately for TanStack Router
                const url = new URL(path, 'http://localhost');
                const pathname = url.pathname;
                const search = Object.fromEntries(url.searchParams.entries());

                if (replace) {
                    navigate({ to: pathname, search, replace: true });
                } else {
                    navigate({ to: pathname, search });
                }
            },
            [IframeBridgeMethod.FIREFLY_WALLET_VISIBILITY]: async ({ visible }) => {
                handlersRef.current.setShowEmbeddedWalletUI(Boolean(visible));
            },
            [IframeBridgeMethod.FIREFLY_WALLET_SKIP_WALLET_AUTH]: async () => {
                // The host page can no longer disable the PIN gate. Kept as a no-op so a
                // host bundle that still sends it does not get a rejected request.
            },
            [IframeBridgeMethod.FIREFLY_WALLET_AUTHORIZED]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.FIREFLY_WALLET_CLOSE]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.FIREFLY_WALLET_OPEN]: async () => {
                throw new Error('Not implemented');
            },
            [IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC]: async (args) => {
                const endHostRequest = beginHostRequest();
                ensureHomePage();
                await handlersRef.current.waitForPrivyLogin();
                const privyEvmWallet = evmAddressRef.current;
                const connector = privyEvmWallet
                    ? await resolveEvmConnector(privyEvmWallet, PRIVY_CONNECTOR_ID)
                    : undefined;
                const walletClient = await getWalletClient(config, { connector: connector ?? undefined });

                store.set(evmRpcRequestContextAtom, {
                    requestOrigin: args.requestOrigin,
                });

                try {
                    switch (args.method) {
                        case 'wallet_switchEthereumChain': {
                            if (
                                Array.isArray(args.params) &&
                                args.params[0] &&
                                'chainId' in args.params[0] &&
                                isHex(args.params[0].chainId)
                            ) {
                                const chainIdHex = args.params[0].chainId;
                                await walletClient.switchChain({
                                    id: Number.parseInt(chainIdHex, 16),
                                });
                            }
                            return null;
                        }
                        case 'eth_chainId': {
                            const chainId = await walletClient.getChainId();
                            return toHex(chainId);
                        }
                        default: {
                            const currentChainId = await walletClient.getChainId().catch(() => undefined);
                            const { requestOrigin: _omit, ...rpcPayload } = args;
                            const requestArgs = withTransactionChainId(
                                rpcPayload as FireflyWalletEvmRpcRequest,
                                currentChainId,
                            );

                            // Open the wallet first so the review (and PIN) UI is visible. Gas
                            // sponsoring for eligible calldata now happens inside the provider,
                            // after the same review the wagmi path gets.
                            iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_OPEN, {});
                            return walletClient.request(requestArgs as never);
                        }
                    }
                } finally {
                    store.set(evmRpcRequestContextAtom, null);
                    endHostRequest();
                }
            },
            [IframeBridgeMethod.FIREFLY_WALLET_SOLANA_RPC]: async ({ method, params: p }): Promise<SolanaResponse> => {
                const endHostRequest = beginHostRequest();
                ensureHomePage();
                await handlersRef.current.waitForPrivyLogin();

                try {
                    switch (method) {
                        case SolanaMethod.SignMessage: {
                            const params = p as SolanaRequestArguments[SolanaMethod.SignMessage];
                            const signature = await privySolanaProvider.signMessage(bs58.decode(params.message));
                            return bs58.encode(signature) as never;
                        }
                        case SolanaMethod.SignAndSendTransaction: {
                            const params = p as SolanaRequestArguments[SolanaMethod.SignAndSendTransaction];
                            const txBytes = bs58.decode(params.transaction);
                            const transaction = web3.VersionedTransaction.deserialize(txBytes);
                            return (await signAndBroadcastSolanaTransaction(privySolanaProvider, transaction)) as never;
                        }
                        case SolanaMethod.SignAndSendAllTransactions: {
                            const params = p as SolanaRequestArguments[SolanaMethod.SignAndSendAllTransactions];
                            return (await signAndBroadcastSolanaTransactions(
                                privySolanaProvider,
                                params.transactions.map((transaction) => {
                                    const txBytes = bs58.decode(transaction);
                                    return web3.VersionedTransaction.deserialize(txBytes);
                                }),
                            )) as never;
                        }
                        case SolanaMethod.SignTransaction: {
                            const params = p as SolanaRequestArguments[SolanaMethod.SignTransaction];
                            const txBytes = bs58.decode(params.transaction);
                            let transaction: web3.Transaction | web3.VersionedTransaction;
                            try {
                                transaction = web3.VersionedTransaction.deserialize(txBytes);
                            } catch {
                                transaction = web3.Transaction.from(txBytes);
                            }

                            const signedTransaction = await privySolanaProvider.signTransaction(transaction);
                            return bs58.encode(
                                isVersionedTransaction(signedTransaction)
                                    ? Buffer.from(signedTransaction.serialize())
                                    : (signedTransaction as web3.Transaction).serialize(),
                            );
                        }
                        default:
                            unreachable(method);
                    }
                } finally {
                    endHostRequest();
                }
            },
            [IframeBridgeMethod.FIREFLY_WALLET_ADD_SESSION_SIGNER]: async ({ address, signers }) => {
                throw new NotImplementedError('Adding session signers is currently not supported in the iframe bridge');
            },
            [IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE]: async ({ chainId, address, message }) => {
                const endHostRequest = beginHostRequest();
                const { waitForPrivyLogin, signEthereumMessage } = handlersRef.current;
                try {
                    await waitForPrivyLogin();
                    if (parseInt(chainId, 16) === solana.id) {
                        const signature = await privySolanaProvider.signMessage(bs58.decode(message));
                        return bs58.encode(signature);
                    }

                    const promise = signEthereumMessage({
                        message,
                        account: address as Address,
                        connector: connectorsRef.current.find((c) => c.id === PRIVY_CONNECTOR_ID),
                    });
                    const signature = await promise;
                    return signature;
                } catch (error) {
                    if ((error as Error)?.message === 'Unable to connect to wallet') {
                        await delay(1000 * 60);
                    }
                    throw error;
                } finally {
                    endHostRequest();
                }
            },
        };

        const cleanupOnRequest = iframeBridgeProvider.onRequest(async (method, params) => {
            try {
                return await allEvents[method](params);
            } catch (error) {
                if (error instanceof Error && 'cause' in error && error.cause) {
                    throw error.cause;
                }
                throw error;
            }
        });

        return () => {
            cleanupOnRequest();
            iframeBridgeProvider.destroy();
        };
    }, []);

    return null;
});
