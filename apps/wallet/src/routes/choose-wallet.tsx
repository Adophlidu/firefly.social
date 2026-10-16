import { envs } from '@dimensiondev/envs/wallet';
import { LoaderIcon } from '@dimensiondev/icons/LoaderIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import type { Connection } from '@reown/appkit/react';
import {
    ConnectionController as CoreConnectionController,
    ConnectionControllerUtil as CoreConnectionControllerUtil,
    ConnectorController as CoreConnectorController,
} from '@reown/appkit-controllers';
import { createFileRoute, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { mainnet } from 'viem/chains';

import { NavigationBar } from '#/components/NavigationBar.js';
import { appKit } from '#/configs/appkit.js';
import { config, wagmiNetworks } from '#/configs/wagmiClient.js';
import { runAsUserConnectionChange, writeActiveConnectingWallet } from '#/helpers/activeConnectingWallet.js';
import { isSupportedAppKitEvmChain, selectAppKitEvmNetworks } from '#/helpers/appKitNetworks.js';
import {
    findEvmWalletConnector,
    installedWalletIds,
    isPhantomConnector,
    waitForNewAccount,
} from '#/helpers/chooseWallet.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { switchEvmConnectorChain } from '#/helpers/resolveEvmConnector.js';

export const Route = createFileRoute('/choose-wallet')({
    component: ChooseWalletPage,
});

interface ChooseableWallet {
    /** Wallet rdns, also the Reown connector id where one is registered. */
    id: string;
    name: string;
    /** Reown explorer logo id; same CDN the connect modal renders its list from. */
    logoId: string;
    chains: 'evm' | 'both';
}

// Curated external wallets (Figma 2856:23395). Chain coverage follows the
// Reown explorer listing.
const WALLETS: ChooseableWallet[] = [
    {
        id: 'io.metamask',
        name: 'MetaMask',
        logoId: 'eebe4a7f-7166-402f-92e0-1f64ca2aa800',
        chains: 'evm',
    },
    { id: 'io.rabby', name: 'Rabby', logoId: '255e6ba2-8dfd-43ad-e88e-57cbb98f6800', chains: 'evm' },
    {
        id: 'com.okex.wallet',
        name: 'OKX Wallet',
        logoId: '45f2f08e-fc0c-4d62-3e63-404e72170500',
        chains: 'both',
    },
    {
        id: 'app.phantom',
        name: 'Phantom',
        logoId: 'b6ec7b81-bb4f-427d-e290-7631e6e50d00',
        chains: 'both',
    },
];

const walletLogoUrl = (logoId: string) =>
    `https://explorer-api.walletconnect.com/v3/logo/md/${logoId}?projectId=${envs.external.NEXT_PUBLIC_W3M_PROJECT_ID}`;

function findPhantomSolanaConnector() {
    return (
        CoreConnectorController.state.allConnectors.find(
            (connector) => connector.chain === 'solana' && isPhantomConnector(connector.id, connector.name),
        ) ?? null
    );
}

/** A stored Solana connection counts as Phantom's however its connector was registered. */
function isPhantomSolanaConnection(connection: { connectorId?: string }) {
    const connector = connection.connectorId
        ? CoreConnectorController.getConnectorById(connection.connectorId)
        : undefined;
    return isPhantomConnector(connection.connectorId, connector?.name);
}

const WalletOptionRow = memo(function WalletOptionRow({
    wallet,
    pending,
    disabled,
    installed,
    onChoose,
}: {
    wallet: ChooseableWallet;
    pending: boolean;
    disabled: boolean;
    installed: boolean;
    onChoose: (wallet: ChooseableWallet) => void;
}) {
    return (
        <button
            type="button"
            className="flex w-full items-center justify-between gap-2 rounded-xl bg-ui-v2-surface-base p-2 text-left disabled:opacity-60"
            disabled={disabled}
            onClick={() => onChoose(wallet)}
        >
            <span className="flex min-w-0 flex-1 items-center gap-2">
                <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-ui-v2-surface-background">
                    <img src={walletLogoUrl(wallet.logoId)} alt="" className="size-10" />
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-[15px] font-medium leading-[22px] text-ui-v2-text-primary">
                        {wallet.name}
                    </span>
                    <span className="text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                        {wallet.chains === 'both' ? <Trans>EVM & Solana</Trans> : <Trans>EVM</Trans>}
                    </span>
                </span>
            </span>
            {pending ? (
                <LoaderIcon className="size-4 shrink-0 animate-spin text-ui-v2-text-tertiary" />
            ) : installed ? (
                <span className="bg-ui-v2-text-success/16 shrink-0 rounded-full px-2 py-1 text-[13px] font-medium leading-4 text-ui-v2-text-success">
                    <Trans>Installed</Trans>
                </span>
            ) : null}
        </button>
    );
});

function solanaConnectionAddresses(): string[] {
    return CoreConnectionControllerUtil.getConnectionsData('solana').connections.flatMap((connection) =>
        connection.accounts.map((account) => account.address),
    );
}

/**
 * A direct connect makes the wallet its namespace's active connection; persist
 * that as the user's choice so it survives reloads (FW-8285). The matcher is
 * the caller's: a stored Solana connection may carry whatever connector id
 * Phantom was registered under, the EVM connector keeps its own.
 */
function rememberDirectConnect(namespace: 'eip155' | 'solana', isConnection: (connection: Connection) => boolean) {
    const connection = CoreConnectionControllerUtil.getConnectionsData(namespace).connections.find(isConnection);
    const address = connection?.accounts[0]?.address;
    if (connection && address) {
        writeActiveConnectingWallet(namespace, {
            connectorId: connection.connectorId,
            address,
        });
    }
}

// The chains a freshly connected wallet may sit on (mainnets only, FW-8286).
const appKitEvmNetworks = selectAppKitEvmNetworks(wagmiNetworks);

function ChooseWalletPage() {
    const navigate = useNavigate();
    const router = useRouter();
    const canGoBack = useCanGoBack();
    const [pendingId, setPendingId] = useState<string | null>(null);
    const [installed, setInstalled] = useState<Set<string>>(() =>
        installedWalletIds(CoreConnectorController.state.allConnectors),
    );
    const mountedRef = useRef(true);
    const pendingRef = useRef(false);

    useEffect(() => {
        // StrictMode remounts effects once; re-arm after the first cleanup.
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        // "Installed" must reflect what actually injected into this frame, not a
        // hardcoded list (FW-8241: the badge claimed MetaMask was installed while
        // clicking it did nothing).
        const read = () => setInstalled(installedWalletIds(CoreConnectorController.state.allConnectors));
        read();
        return CoreConnectorController.subscribeKey('allConnectors', read);
    }, []);

    const handleChoose = useCallback(
        async (wallet: ChooseableWallet) => {
            if (pendingRef.current) return;

            // Phantom connects through its Solana adapter (configs/solanaClient.ts);
            // every other wallet direct-connects through its EVM connector when the
            // extension injected into this frame (MIPD, FW-8241) and falls back to
            // the modal otherwise.
            const isPhantom = wallet.id === 'app.phantom';
            const connector = isPhantom
                ? findPhantomSolanaConnector()
                : findEvmWalletConnector(CoreConnectorController.state.allConnectors, wallet.id);
            if (!connector) {
                // Not injecting into this frame — the modal's WalletConnect flow.
                // Explicit view: a bare open() shows Account for a connected user.
                appKit.open({ view: 'Connect' });
                return;
            }

            pendingRef.current = true;
            setPendingId(wallet.id);

            try {
                if (isPhantom) {
                    const knownAccounts = new Set(solanaConnectionAddresses());
                    // A pre-existing Phantom connection needs no new account to land;
                    // the known set alone must not decide this — it also holds the
                    // embedded wallet's accounts (FW-8241).
                    const phantomAlreadyConnected = CoreConnectionControllerUtil.getConnectionsData(
                        'solana',
                    ).connections.some(
                        (connection) => isPhantomSolanaConnection(connection) && connection.accounts.length > 0,
                    );
                    // Wait for a Phantom account to land (see waitForNewAccount);
                    // a silent no-op falls back to the modal's WalletConnect path.
                    const connected = await runAsUserConnectionChange(async () => {
                        await CoreConnectionController.connectExternal(connector, 'solana');
                        const landed =
                            phantomAlreadyConnected ||
                            (await waitForNewAccount(
                                knownAccounts,
                                4000,
                                () => mountedRef.current,
                                solanaConnectionAddresses,
                            ));
                        if (landed) rememberDirectConnect('solana', isPhantomSolanaConnection);
                        return landed;
                    });
                    if (!connected) {
                        if (mountedRef.current) appKit.open({ view: 'Connect' });
                        return;
                    }
                } else {
                    // wagmi's connect resolves with the accounts once the user
                    // approves the extension popup — no Phantom-style account
                    // poll needed.
                    await runAsUserConnectionChange(async () => {
                        await CoreConnectionController.connectExternal(connector, 'eip155');
                        rememberDirectConnect('eip155', (candidate) => candidate.connectorId === connector.id);
                    });
                    // The wallet may sit on a chain appkit does not offer
                    // (testnets are filtered out). Prompt the switch now — the
                    // extension shows its own UI — and keep the wallet
                    // connected when declined: per-transaction chain switching
                    // still guards later interactions (FW-8286).
                    // By the appkit connector's id: it may have matched on info.rdns.
                    const wagmiConnector = config.connectors.find((c) => c.id === connector.id);
                    if (wagmiConnector) {
                        const chainId = await wagmiConnector.getChainId().catch(() => null);
                        if (chainId !== null && !isSupportedAppKitEvmChain(appKitEvmNetworks, chainId)) {
                            await switchEvmConnectorChain(wagmiConnector, mainnet.id).catch(() => {
                                if (mountedRef.current) {
                                    enqueueErrorMessage(
                                        <Trans>
                                            Firefly doesn't support this network. Switch the network in your wallet to
                                            continue.
                                        </Trans>,
                                    );
                                }
                            });
                        }
                    }
                }
                // Return to Connecting Wallets rather than pushing a second copy,
                // so back from there goes to its opener, not here (FW-8283).
                if (mountedRef.current) {
                    if (canGoBack) router.history.back();
                    else navigate({ to: '/connecting-wallets', replace: true });
                }
            } catch (error) {
                // Dismissing the extension popup is a choice, not a failure —
                // no toast for it (appkit's UserRejectedRequestError or EIP-1193 4001).
                const isUserRejected =
                    (typeof error === 'object' &&
                        error !== null &&
                        'name' in error &&
                        error.name === 'UserRejectedRequestError') ||
                    (typeof error === 'object' && error !== null && 'code' in error && error.code === 4001);
                if (!isUserRejected && mountedRef.current) {
                    enqueueErrorMessage(<Trans>Failed to connect wallet.</Trans>);
                }
            } finally {
                pendingRef.current = false;
                if (mountedRef.current) setPendingId(null);
            }
        },
        [canGoBack, navigate, router],
    );

    return (
        <div className="ui-v2 flex min-h-full w-full flex-1 flex-col items-center bg-ui-v2-surface-background">
            <div className="flex w-full max-w-[800px] flex-1 flex-col">
                {/* Back follows history so the connect sub-flow (connecting-wallets →
                    here → connect lands back there → back) drains to its entry instead
                    of pushing connecting-wallets again; the linear flow's parent is the
                    fallback (FW-8283). */}
                <NavigationBar
                    className="shrink-0 bg-ui-v2-surface-background"
                    onBack={() => (canGoBack ? router.history.back() : navigate({ to: '/connecting-wallets' }))}
                >
                    <Trans>Choose Wallet</Trans>
                </NavigationBar>

                <div className="flex w-full flex-1 flex-col gap-2 px-4 pb-28 pt-4">
                    {WALLETS.map((wallet) => (
                        <WalletOptionRow
                            key={wallet.id}
                            wallet={wallet}
                            pending={pendingId === wallet.id}
                            disabled={pendingId !== null}
                            installed={installed.has(wallet.id)}
                            onChoose={handleChoose}
                        />
                    ))}
                </div>

                <div className="sticky bottom-0 w-full bg-ui-v2-surface-background px-4 pb-6 pt-2">
                    <button
                        type="button"
                        className={classNames(
                            'flex h-[52px] w-full items-center justify-center gap-2 rounded-full',
                            'bg-ui-v2-action-neutral text-base font-medium text-ui-v2-text-on-primary',
                            'duration-100 active:scale-[0.98] disabled:opacity-60',
                        )}
                        disabled={!!pendingId}
                        onClick={() => appKit.open({ view: 'AllWallets' })}
                    >
                        <Trans>More wallets</Trans>
                    </button>
                </div>
            </div>
        </div>
    );
}
