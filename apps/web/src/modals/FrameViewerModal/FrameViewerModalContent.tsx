import { EMPTY_LIST } from '@dimensiondev/constants';
import { EIP6963_PROVIDER_DESCRIPTION } from '@dimensiondev/constants/static';
import { useAsync } from '@dimensiondev/hooks/useAsync';
import { useStateMachine } from '@dimensiondev/hooks/useStateMachine';
import { type MiniAppEndpoint, useMiniAppEndpoint } from '@dimensiondev/miniapps/useMiniAppEndpoint';
import { classNames } from '@dimensiondev/utils/classNames';
import { delay } from '@dimensiondev/utils/delay';
import { switchEthereumChain } from '@dimensiondev/web3/actions/switchEthereumChain';
import { EthereumMethodType } from '@dimensiondev/web3/enums';
import { Trans } from '@lingui/react/macro';
import { getConnection } from '@wagmi/core';
import { useEffect, useMemo, useRef } from 'react';
import { type Address, type Hex, numberToHex } from 'viem';
import { useChainId, useConnection } from 'wagmi';

import { frameSwapToken } from '#/components/Frame/V2/frameSwapToken.js';
import { Image } from '#/components/Image.js';
import { wagmiConfig } from '#/configs/wagmiClient.js';
import { privyEvmProvider } from '#/connectors/PrivyConnector.js';
import { PRIVY_CONNECTOR_ID } from '#/constants/privy.js';
import { createEIP1193Provider } from '#/helpers/createEIP1193Provider.js';
import { eip5792Polyfill } from '#/helpers/eip5792Polyfill.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { getWalletClientRequired } from '#/helpers/getWalletClientRequired.js';
import { describeMiniApp } from '#/helpers/miniAppRpc.js';
import { guardMiniAppRequest } from '#/modals/FrameViewerModal/guardMiniAppRequest.js';
import {
    RelayConfirmationPopover,
    RelayConfirmationPopoverRef,
} from '#/modals/FrameViewerModal/RelayConfirmationPopover.js';
import { checkMiniAppBlocking } from '#/providers/firefly/worker/checkMiniAppBlocking.js';
import { createFarcasterFrameHost, type FireflyFrameHost } from '#/providers/frame/createFarcasterFrameHost.js';
import { captureFrameActionEvent } from '#/providers/telemetry/captureFrameActionEvent.js';
import type { FrameV2 } from '#/types/frame.js';

function isFireflyWalletConnected() {
    return getConnection(wagmiConfig).connector?.id === PRIVY_CONNECTOR_ID;
}

function createEthProvider(frame: FrameV2) {
    const miniApp = describeMiniApp(frame);

    return createEIP1193Provider(
        guardMiniAppRequest(
            eip5792Polyfill(async (parameters) => {
                const { method, params } = parameters;

                const client = await getWalletClientRequired(wagmiConfig);

                switch (method) {
                    case EthereumMethodType.ETH_REQUEST_ACCOUNTS:
                        return [client.account.address];
                    case EthereumMethodType.WALLET_SWITCH_ETHEREUM_CHAIN:
                        try {
                            const chain = params[0] as { chainId: string };
                            const chainId = Number.parseInt(chain.chainId, 16);
                            await switchEthereumChain(wagmiConfig, chainId);
                        } catch (error) {
                            enqueueMessageFromError(error, <Trans>Failed to switch chain</Trans>);
                            throw error;
                        }

                        return;
                    case EthereumMethodType.ETH_SEND_TRANSACTION: {
                        await captureFrameActionEvent('others', frame, client.account.address, true);
                        const txParams = parameters.params[0] as { to: Address; data?: Hex; value?: string };
                        const value = txParams.value ? BigInt(txParams.value) : undefined;
                        const hash = isFireflyWalletConnected()
                            ? // Sent straight to the Firefly wallet so its approval UI names the mini app
                              // (`requestOrigin`) instead of the site; wagmi's client cannot carry it.
                              // Shaped like viem's eth_sendTransaction request (from + hex chainId/value).
                              await privyEvmProvider.request<Hex>({
                                  method,
                                  params: [
                                      {
                                          from: client.account.address,
                                          to: txParams.to,
                                          data: txParams.data,
                                          value: value === undefined ? undefined : numberToHex(value),
                                          chainId: numberToHex(await client.getChainId()),
                                      },
                                  ],
                                  requestOrigin: miniApp.host,
                              })
                            : await client.sendTransaction({ to: txParams.to, data: txParams.data, value });
                        await captureFrameActionEvent('others', frame, client.account.address);
                        return hash;
                    }
                    default:
                        if (isFireflyWalletConnected()) {
                            return privyEvmProvider.request({ method, params, requestOrigin: miniApp.host });
                        }
                        return client.request(parameters as Parameters<typeof client.request>[0]);
                }
            }),
            miniApp,
        ),
    );
}

export interface FrameViewerModalOpenProps {
    ready: boolean;
    frame: FrameV2;
    frameHost: FireflyFrameHost;
}

export type FrameViewerModalCloseProps = void;

interface Props {
    open: boolean;
    onClose?: () => void;
    props: FrameViewerModalOpenProps | null;
    setProps: React.Dispatch<React.SetStateAction<FrameViewerModalOpenProps | null>>;
}

export default function FrameViewerModalContent({ open, props }: Props) {
    const frameRef = useRef<HTMLIFrameElement | null>(null);

    const account = useConnection();
    const chainId = useChainId();

    const endpointRef = useRef<MiniAppEndpoint | null>(null);
    const iframeUrl = props?.frame?.button.action.url;

    const machine = useStateMachine<'idle' | 'ready' | 'timeout' | 'blocking'>({
        initialState: 'idle',
        transitions: {
            idle: ['ready', 'blocking', 'timeout'],
            ready: EMPTY_LIST,
            timeout: EMPTY_LIST,
            blocking: EMPTY_LIST,
        },
    });

    useEffect(() => {
        if (open) return;
        machine.transition('idle');
    }, [open]);

    useEffect(() => {
        if (!props?.ready) return;
        machine.transition('ready');
    }, [props?.ready]);

    useAsync(async () => {
        // after 5 seconds, check if the mini app is blocked
        await delay(5000);

        const response = iframeUrl ? await checkMiniAppBlocking(iframeUrl) : null;
        if (response?.isBlocked) machine.transition('blocking');
        else machine.transition('ready');
    }, [iframeUrl]);

    const ethProvider = useMemo(
        () => (props?.frame ? createEthProvider(props.frame) : undefined),
        // account / chainId only trigger a rebuild; the eth provider reads wallet state at
        // call time. Kept in lockstep with the host below to match the pre-hook behaviour.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [props?.frame, account, chainId],
    );

    const sdk = useMemo(() => {
        if (!props?.frameHost) return null;
        return createFarcasterFrameHost(props.frameHost.context, {
            ...props.frameHost.options,
            eip6963RequestProvider: () => {
                endpointRef.current?.emit({
                    event: 'eip6963:announceProvider',
                    info: EIP6963_PROVIDER_DESCRIPTION,
                });
            },
            swapToken: frameSwapToken,
        });
        // Rebuilt on account / chain changes so a running mini app picks them up.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props?.frame, props?.frameHost, account, chainId]);

    useMiniAppEndpoint({
        iframeRef: frameRef,
        endpointRef,
        miniAppUrl: iframeUrl,
        sdk,
        ethProvider,
        onExpose: () => {
            const timer = setTimeout(() => machine.transition('timeout'), 1000 * 60 * 3); // 3 minutes
            return () => clearTimeout(timer);
        },
    });

    if (!open || !props) return null;

    const { frame } = props;

    return (
        <>
            <RelayConfirmationPopover ref={RelayConfirmationPopoverRef.register} />
            <iframe
                className={classNames('no-scrollbar size-full opacity-100', machine.is('blocking') ? 'hidden' : '')}
                ref={frameRef}
                src={frame.button.action.url}
                allow="clipboard-write 'src'"
                sandbox="allow-forms allow-scripts allow-popups allow-same-origin"
                style={{
                    backgroundColor: frame.button.action.splashBackgroundColor,
                }}
            />
            {machine.is('blocking') ? (
                <div className="absolute inset-0 top-[60px] flex min-h-0 grow flex-col items-center justify-center bg-bg dark:bg-darkBottom">
                    <p className="p-2 text-sm font-bold">
                        <Trans>This mini app works only inside Farcaster. Open it there to check it out.</Trans>
                    </p>
                    <a
                        href={`https://farcaster.xyz/?launchFrameUrl=${frame.button.action.url}`}
                        className="rounded-lg bg-lightBg px-3 py-2 font-bold text-lightHighlight dark:bg-fireflyBrand dark:text-white"
                        target="_blank"
                        rel="noreferrer"
                    >
                        <Trans>Go to Farcaster</Trans>
                    </a>
                </div>
            ) : machine.is('timeout') ? (
                <div className="absolute inset-0 top-[60px] flex items-center justify-center bg-primaryBottom">
                    <p className="text-sm">
                        <Trans>Something went wrong. Please try again later.</Trans>
                    </p>
                </div>
            ) : machine.is('idle') ? (
                <div
                    className="absolute inset-0 top-[60px] flex items-center justify-center"
                    style={{
                        backgroundColor: frame.button.action.splashBackgroundColor,
                    }}
                >
                    <Image
                        alt={frame.button.title}
                        width={80}
                        height={80}
                        src={frame.button.action.splashImageUrl}
                        fallback="avatar"
                    />
                </div>
            ) : null}
        </>
    );
}
