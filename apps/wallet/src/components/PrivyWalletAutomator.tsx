import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { ConnectionController as CoreConnectionController } from '@reown/appkit-controllers';
import { useQuery } from '@tanstack/react-query';
import { ClientOnly } from '@tanstack/react-router';
import { useAtom, useAtomValue } from 'jotai';
import { memo, useEffect, useMemo, useRef } from 'react';
import { sha256, stringToHex } from 'viem';
import { useConnect, useConnections, useConnectors, useDisconnect } from 'wagmi';

import { privySolanaProvider } from '#/connectors/PrivySolanaWalletAdapter.js';
import { logger } from '#/lib/Logger.js';
import { evmWalletAddressAtom, solanaWalletAddressAtom } from '#/store/embeddedWallets.js';
import { fireflySessionTokenAtom } from '#/store/fireflySession.js';
import { getPrivyWalletApi } from '#/store/privyWalletApiAtom.js';

const PrivyWalletAutomatorBase = memo(function PrivyWalletAutomator() {
    const token = useAtomValue(fireflySessionTokenAtom);
    // Query keys end up in devtools and persisted caches; key on a digest instead of the raw JWT.
    const tokenDigest = useMemo(() => (token ? sha256(stringToHex(token)).slice(0, 18) : null), [token]);
    const connectors = useConnectors();
    const connections = useConnections();
    const { mutate: connect } = useConnect();
    const { mutate: disconnect } = useDisconnect();
    const privyConnectInFlight = useRef(false);

    const [evmAddress, setEvmAddress] = useAtom(evmWalletAddressAtom);
    const [solanaAddress, setSolanaAddress] = useAtom(solanaWalletAddressAtom);

    useQuery({
        queryKey: ['privy', 'user', tokenDigest],
        enabled: !!token,
        retry: 6,
        staleTime: 1000 * 60 * 60, // 1 hour
        queryFn: () => getPrivyWalletApi().getPrivyUser(),
        select: (data) => {
            if (!data) return null;

            const evmAccount = data.linked_accounts.find(
                (acc) => acc.type === 'wallet' && acc.connector_type === 'embedded' && acc.chain_type === 'ethereum',
            );
            const solanaAccount = data.linked_accounts.find(
                (acc) => acc.type === 'wallet' && acc.connector_type === 'embedded' && acc.chain_type === 'solana',
            );

            setEvmAddress(evmAccount?.address ?? null);
            setSolanaAddress(solanaAccount?.address ?? null);

            return {
                evmAddress: evmAccount?.address ?? null,
                solanaAddress: solanaAccount?.address ?? null,
            };
        },
    });

    // Evm wallet connection automator
    useEffect(() => {
        const privyConnector = connectors.find((c) => c.id === PRIVY_CONNECTOR_ID);
        const privyConnections = connections.filter((c) => c.connector.id === PRIVY_CONNECTOR_ID);

        // External connectors (MIPD, FW-8241) may connect alongside the embedded
        // wallet as their own wagmi connections — never disconnect them: they
        // share the per-origin eth_accounts grant with the host app, and
        // revoking it here broke the host's MetaMask (FW-7834).
        if (evmAddress && privyConnections.length === 0 && privyConnector) {
            // A connection event or late MIPD registration can re-run this
            // effect while connect() is still awaiting the review/PIN modal —
            // one connect in flight at a time.
            if (privyConnectInFlight.current) return;
            privyConnectInFlight.current = true;
            logger.info('Connecting to Privy EVM wallet...');
            // connect() adds the Privy connection and makes it current, so the
            // embedded wallet also stays the active signer after an external
            // connector was restored as current on mount.
            connect(
                { connector: privyConnector },
                {
                    onSettled: () => {
                        privyConnectInFlight.current = false;
                    },
                },
            );
        } else if (!evmAddress && privyConnections.length > 0) {
            logger.info('Disconnecting from Privy EVM wallet...');

            for (const connection of privyConnections) {
                disconnect({ connector: connection.connector });
            }
        }
    }, [evmAddress, connections, connectors, connect, disconnect]);

    // Solana wallet connection automator
    useEffect(() => {
        async function syncSolanaState() {
            const adapter = privySolanaProvider.adapter;
            if (solanaAddress && !adapter.connected && !adapter.connecting) {
                logger.info('Connecting to Privy Solana wallet...');

                try {
                    await CoreConnectionController.connectExternal(privySolanaProvider, privySolanaProvider.chain);
                } catch (error) {
                    logger.error('Failed to connect to Privy Solana wallet', error);
                }
            } else if (!solanaAddress && adapter.connected) {
                logger.info('Disconnecting from Privy Solana wallet...');

                try {
                    await CoreConnectionController.disconnectConnector({
                        id: PRIVY_CONNECTOR_ID,
                        namespace: 'solana',
                    });
                } catch (error) {
                    logger.error('Failed to disconnect from Privy Solana wallet', error);
                }
            }
        }

        syncSolanaState();
    }, [solanaAddress]);

    // Notify parent frame of wallet auth status
    useEffect(() => {
        // Keep legacy behavior: notify parent frame once auth session exists,
        // instead of requiring both embedded wallet addresses to be present.
        if (!token) return;

        const FAST_INTERVAL = 1_000;
        const SLOW_INTERVAL = 10_000;
        const FAST_PHASE_DURATION = 60_000;
        const startTime = Date.now();
        let timerId: ReturnType<typeof setTimeout>;

        const send = () => {
            iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_AUTHORIZED, {}).catch(() => {});
        };

        const tick = () => {
            send();
            const elapsed = Date.now() - startTime;
            const interval = elapsed < FAST_PHASE_DURATION ? FAST_INTERVAL : SLOW_INTERVAL;
            timerId = setTimeout(tick, interval);
        };

        tick();

        return () => clearTimeout(timerId);
    }, [token]);

    return null;
});

export function PrivyWalletAutomator() {
    return (
        <ClientOnly>
            <PrivyWalletAutomatorBase />
        </ClientOnly>
    );
}
