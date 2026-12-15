import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { getNetworkTypeFromCaipAddress } from '@dimensiondev/web3/utils/getNetworkTypeFromCaipAddress';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import {
    ChainController as CoreChainController,
    ConnectionController as CoreConnectionController,
    RouterController as CoreRouterController,
    SnackController as CoreSnackController,
} from '@reown/appkit-controllers';
import { useLocation } from '@tanstack/react-router';
import { last } from 'lodash-es';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import urlcat from 'urlcat';
import { getConnections, reconnect } from 'wagmi/actions';

import { appkit } from '#/configs/appkit.js';
import { loadWagmiClient } from '#/configs/wagmiClientLoader.js';
import { closeWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { isPrivyAddress } from '#/helpers/isPrivyAddress.js';
import { WalletConnectContext } from '#/hooks/useWalletConnectContext.js';
import { walletRouter } from '#/modals/WalletConnectModal/routes.js';
import { captureConnectWalletEvent } from '#/providers/telemetry/captureConnectWalletEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';

export const WC_URI_TIMEOUT_MS = 15_000;

interface WcConnectingViewElement extends HTMLElement {
    platform?: string;
}

interface RelayerWithTransport {
    transportClose?: () => Promise<void>;
    provider?: { disconnect?: () => Promise<void> };
}

interface UniversalProviderWithRelayer {
    session?: unknown;
    client?: { core?: { relayer?: RelayerWithTransport } };
}

async function closeIdleRelayTransport() {
    try {
        const provider = (await appkit.getUniversalProvider()) as UniversalProviderWithRelayer | undefined;
        // Never disrupt an active WalletConnect session.
        if (provider?.session) return;
        const relayer = provider?.client?.core?.relayer;
        if (!relayer) return;
        await relayer.provider?.disconnect?.().catch(() => undefined);
        await relayer.transportClose?.();
    } catch {
        // Best-effort cleanup so a stalled relay backoff loop does not block a fresh retry.
    }
}

function extractRawAddress(caipAddress?: string): string | undefined {
    if (!caipAddress) return undefined;
    return last(caipAddress.split(':')) || undefined;
}

function rewriteAppKitRouter(onGoBack: () => void) {
    const originalPush = CoreRouterController.push;
    const originalGoBack = CoreRouterController.goBack;

    CoreRouterController.push = (path, ...rest) => {
        const wallet = rest[0]?.wallet;
        if (path === 'Downloads' && wallet) {
            CoreRouterController.state.data = { wallet };
            walletRouter.navigate({ to: urlcat('/download', { name: encodeURIComponent(wallet.name || '') }) });
        } else {
            originalPush.call(CoreRouterController, path, ...rest);
        }
    };

    CoreRouterController.goBack = () => {
        onGoBack();
    };

    return () => {
        CoreRouterController.push = originalPush;
        CoreRouterController.goBack = originalGoBack;
    };
}

export default memo(function ConnectingWcView() {
    const location = useLocation();
    const { origin } = WalletConnectContext.useContainer();
    const wcViewRef = useRef<WcConnectingViewElement | null>(null);
    const completedRef = useRef(false);
    const failedRef = useRef(false);
    const initialRawAddressRef = useRef(extractRawAddress(CoreChainController.state.activeCaipAddress));
    const [attempt, setAttempt] = useState(0);
    const [failed, setFailed] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | undefined>();

    const handleConnectedAddress = useCallback(
        async (address?: string) => {
            const rawAddress = extractRawAddress(address);
            if (completedRef.current || !address || !rawAddress || isPrivyAddress(rawAddress)) return;
            if (isSameAddress(rawAddress, initialRawAddressRef.current)) return;

            completedRef.current = true;
            const networkType = getNetworkTypeFromCaipAddress(address);

            if (address.startsWith('eip155:')) {
                try {
                    const { wagmiConfig } = await loadWagmiClient();
                    const hasSyncedAddress = getConnections(wagmiConfig).some((conn) =>
                        conn.accounts.some((account) => isSameAddress(account, rawAddress)),
                    );
                    if (!hasSyncedAddress) {
                        await reconnect(wagmiConfig);
                    }
                } catch {
                    // reconnect may fail if no connectors hold stored state yet
                }
            }

            closeWalletConnectModal(networkType ? { networkType, address: rawAddress } : undefined);
            captureConnectWalletEvent(EventId.CONNECT_WALLET_SUCCESS, {
                name: location.search.name,
                origin,
                address,
                connect_time: location.search.now,
                connect_success_time: Date.now(),
            });
        },
        [location.search.name, location.search.now, origin],
    );

    const handleRetry = useCallback(async () => {
        if (retrying) return;
        setRetrying(true);
        await closeIdleRelayTransport();
        failedRef.current = false;
        CoreSnackController.hide();
        CoreConnectionController.setWcError(false);
        CoreConnectionController.resetWcConnection();
        setErrorMessage(undefined);
        setRetrying(false);
        setFailed(false);
        setAttempt((prev) => prev + 1);
    }, [retrying]);

    useEffect(() => {
        if (failed) return;

        let uriTimer: ReturnType<typeof setTimeout> | undefined;
        // Clear stale error/snack state left by a prior closed attempt without touching an in-flight URI.
        CoreConnectionController.setWcError(false);
        CoreSnackController.hide();

        const readSnackError = () =>
            CoreSnackController.state.variant === 'error' ? CoreSnackController.state.message || undefined : undefined;

        const failWith = (message?: string) => {
            if (completedRef.current) return;
            if (message) setErrorMessage(message);
            if (failedRef.current) return;
            failedRef.current = true;
            clearTimeout(uriTimer);
            setFailed(true);
        };

        const onResume = () => {
            void handleConnectedAddress(CoreChainController.state.activeCaipAddress);
        };
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') onResume();
        };

        if (!CoreConnectionController.state.wcUri && wcViewRef.current?.platform !== 'browser') {
            uriTimer = setTimeout(() => {
                if (completedRef.current || CoreConnectionController.state.wcUri) return;
                CoreConnectionController.resetWcConnection();
                void closeIdleRelayTransport();
                failWith();
            }, WC_URI_TIMEOUT_MS);
        }

        const unsubscribeAddress = CoreChainController.subscribeKey('activeCaipAddress', (address) => {
            void handleConnectedAddress(address);
        });
        const unsubscribeUri = CoreConnectionController.subscribeKey('wcUri', (uri) => {
            if (uri) clearTimeout(uriTimer);
        });
        const unsubscribeError = CoreConnectionController.subscribeKey('wcError', (hasError) => {
            if (hasError) failWith(readSnackError());
        });
        const unsubscribeSnack = CoreSnackController.subscribeKey('open', (open) => {
            if (open) {
                const message = readSnackError();
                if (message) failWith(message);
            }
        });
        const unsubscribeRouter = rewriteAppKitRouter(() => {
            const snackError = readSnackError();
            if (failedRef.current || CoreConnectionController.state.wcError || snackError) {
                failWith(snackError);
                return;
            }
            walletRouter.history.back();
        });

        onResume();

        window.addEventListener('focus', onResume);
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            clearTimeout(uriTimer);
            unsubscribeAddress();
            unsubscribeUri();
            unsubscribeError();
            unsubscribeSnack();
            unsubscribeRouter();
            window.removeEventListener('focus', onResume);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [attempt, failed, handleConnectedAddress]);

    if (failed) {
        return (
            <LoadErrorFallback
                size="md"
                description={errorMessage}
                retrying={retrying}
                onRetry={() => void handleRetry()}
            />
        );
    }

    return <w3m-connecting-wc-view key={attempt} ref={wcViewRef} />;
});
