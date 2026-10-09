import { envs } from '@dimensiondev/envs/wallet';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import {
    ConnectionController as CoreConnectionController,
    ConnectionControllerUtil as CoreConnectionControllerUtil,
    ConnectorController as CoreConnectorController,
} from '@reown/appkit-controllers';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Loader2 } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';

import { NavigationBar } from '#/components/NavigationBar.js';
import { appKit } from '#/configs/appkit.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';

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
    installed: boolean;
}

// Curated external wallets (Figma 2856:23395). Chain coverage follows the
// Reown explorer listing.
const WALLETS: ChooseableWallet[] = [
    {
        id: 'io.metamask',
        name: 'MetaMask',
        logoId: 'eebe4a7f-7166-402f-92e0-1f64ca2aa800',
        chains: 'evm',
        installed: true,
    },
    { id: 'io.rabby', name: 'Rabby', logoId: '255e6ba2-8dfd-43ad-e88e-57cbb98f6800', chains: 'evm', installed: false },
    {
        id: 'com.okex.wallet',
        name: 'OKX Wallet',
        logoId: '45f2f08e-fc0c-4d62-3e63-404e72170500',
        chains: 'both',
        installed: true,
    },
    {
        id: 'app.phantom',
        name: 'Phantom',
        logoId: 'b6ec7b81-bb4f-427d-e290-7631e6e50d00',
        chains: 'both',
        installed: true,
    },
];

const walletLogoUrl = (logoId: string) =>
    `https://explorer-api.walletconnect.com/v3/logo/md/${logoId}?projectId=${envs.external.NEXT_PUBLIC_W3M_PROJECT_ID}`;

/**
 * Phantom's Solana connector is registered from the wallet-standard registry
 * only when the extension actually injects into this frame; its id may be the
 * rdns, the wallet name or an explorer UUID depending on who registered it.
 */
function isPhantomConnector(id: string | undefined, name?: string | null) {
    return /phantom/i.test(`${id ?? ''} ${name ?? ''}`);
}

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
    onChoose,
}: {
    wallet: ChooseableWallet;
    pending: boolean;
    disabled: boolean;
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
                <Loader2 className="size-4 shrink-0 animate-spin text-ui-v2-text-tertiary" />
            ) : wallet.installed ? (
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
 * Wait for a Solana account that was not there before `connectExternal` was
 * called. The call resolves before the adapter's async accountChanged lands —
 * and it also resolves when nothing ever connected (the extension never
 * injected into this frame, FW-8241) — so the address diff, not the call
 * itself, decides success. Stops polling once the page is gone.
 */
async function waitForNewSolanaAccount(known: Set<string>, timeoutMs: number, isActive: () => boolean) {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
        if (!isActive()) return false;
        const arrived = solanaConnectionAddresses().some((address) => !known.has(address));
        if (arrived || Date.now() >= deadline) return arrived;
        await new Promise((resolve) => setTimeout(resolve, 150));
    }
}

function ChooseWalletPage() {
    const navigate = useNavigate();
    const [pendingId, setPendingId] = useState<string | null>(null);
    const mountedRef = useRef(true);
    const pendingRef = useRef(false);

    useEffect(() => {
        // StrictMode remounts effects once; re-arm after the first cleanup.
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);

    const handleChoose = useCallback(
        async (wallet: ChooseableWallet) => {
            if (pendingRef.current) return;
            // Phantom is registered as a Solana adapter (configs/solanaClient.ts),
            // so it can connect directly. EVM extensions stay undetectable in this
            // iframe (MIPD off, FW-7834) and go through the modal's WalletConnect flow.
            if (wallet.id !== 'app.phantom') {
                appKit.open();
                return;
            }

            pendingRef.current = true;
            setPendingId(wallet.id);

            try {
                const connector = findPhantomSolanaConnector();
                if (!connector) {
                    // Phantom is not injecting into this frame — fall back to the
                    // modal (WalletConnect path) instead of failing outright.
                    if (mountedRef.current) appKit.open();
                    return;
                }
                const knownAccounts = new Set(solanaConnectionAddresses());
                // A pre-existing Phantom connection needs no new account to land;
                // the known set alone must not decide this — it also holds the
                // embedded wallet's accounts (FW-8241).
                const phantomAlreadyConnected = CoreConnectionControllerUtil.getConnectionsData(
                    'solana',
                ).connections.some(
                    (connection) => isPhantomSolanaConnection(connection) && connection.accounts.length > 0,
                );
                await CoreConnectionController.connectExternal(connector, 'solana');
                // Wait for a Phantom account to land (see waitForNewSolanaAccount);
                // a silent no-op falls back to the modal's WalletConnect path.
                const connected =
                    phantomAlreadyConnected ||
                    (await waitForNewSolanaAccount(knownAccounts, 4000, () => mountedRef.current));
                if (!connected) {
                    if (mountedRef.current) appKit.open();
                    return;
                }
                if (mountedRef.current) navigate({ to: '/connecting-wallets' });
            } catch {
                if (mountedRef.current) enqueueErrorMessage(<Trans>Failed to connect wallet.</Trans>);
            } finally {
                pendingRef.current = false;
                if (mountedRef.current) setPendingId(null);
            }
        },
        [navigate],
    );

    return (
        <div className="ui-v2 flex min-h-full w-full flex-1 flex-col items-center bg-ui-v2-surface-background">
            <div className="flex w-full max-w-[800px] flex-1 flex-col">
                <NavigationBar
                    className="shrink-0 bg-ui-v2-surface-background"
                    onBack={() => navigate({ to: '/connecting-wallets' })}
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
                        onClick={() => appKit.open()}
                    >
                        <Trans>More wallets</Trans>
                    </button>
                </div>
            </div>
        </div>
    );
}
