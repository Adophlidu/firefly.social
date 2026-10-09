import AddIcon from '@dimensiondev/assets/add-small.svg';
import EthLinearIcon from '@dimensiondev/assets/eth-linear.svg';
import SolanaIcon from '@dimensiondev/assets/solana.svg';
import { Switch } from '@dimensiondev/ui/Switch';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { memo, useCallback } from 'react';

import SettingIcon from '#/assets/firefly-wallet/settings.svg';
import { NavigationBar, NavigationBarRight } from '#/components/NavigationBar.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { type ConnectingWallet, switchConnectingWallet, useConnectingWallets } from '#/hooks/useConnectingWallets.js';

export const Route = createFileRoute('/connecting-wallets')({
    component: ConnectingWalletsPage,
});

const WalletRow = memo(function WalletRow({
    wallet,
    onToggle,
}: {
    wallet: ConnectingWallet;
    onToggle: (wallet: ConnectingWallet) => void;
}) {
    // Design (Figma 2699:22233): the address (or ENS) is the single primary
    // label in mono; embedded wallets show a monochrome glyph on a neutral
    // circle, external wallets their brand mark.
    const isAddress = wallet.displayName === wallet.address;
    const label = isAddress ? formatAddress(wallet.address, 4) : wallet.displayName;
    const namespaceLabel = wallet.namespace === 'eip155' ? 'EVM' : 'Solana';
    return (
        <div className="flex w-full items-center gap-2 rounded-xl bg-ui-v2-surface-base p-2">
            {!wallet.isEmbedded && wallet.icon ? (
                <img src={wallet.icon} alt="" className="size-8 shrink-0 rounded-full" />
            ) : (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ui-v2-surface-elevated text-ui-v2-text-primary">
                    {wallet.namespace === 'eip155' ? (
                        <EthLinearIcon className="size-4" />
                    ) : (
                        <SolanaIcon className="size-4" />
                    )}
                </span>
            )}
            <div
                className={classNames('min-w-0 flex-1 truncate text-sm font-medium leading-5 text-ui-v2-text-primary', {
                    'font-mono': isAddress,
                })}
            >
                {label}
            </div>
            <Switch
                checked={wallet.isActive}
                aria-label={`${wallet.name} ${namespaceLabel}`}
                size="small"
                tone="none"
                className="h-5 w-9 bg-ui-v2-surface-elevated data-[checked]:bg-ui-v2-action-primary dark:data-[checked]:bg-ui-v2-action-primary"
                thumbClassName="size-4 bg-white group-data-[checked]:translate-x-[18px] dark:bg-white"
                onChange={() => onToggle(wallet)}
            />
        </div>
    );
});

function ConnectingWalletsPage() {
    const navigate = useNavigate();
    const { fireflyWallets, externalWallets } = useConnectingWallets();

    const handleToggle = useCallback(async (wallet: ConnectingWallet) => {
        if (wallet.isActive) return;

        try {
            await switchConnectingWallet(wallet);
        } catch {
            enqueueErrorMessage(<Trans>Failed to switch wallet.</Trans>);
        }
    }, []);

    return (
        <div className="ui-v2 flex min-h-full w-full flex-1 flex-col items-center bg-ui-v2-surface-background">
            <div className="flex w-full max-w-[800px] flex-1 flex-col">
                <NavigationBar
                    className="shrink-0 bg-ui-v2-surface-background"
                    onBack={() => navigate({ to: '/', replace: true })}
                >
                    <Trans>Connecting Wallets</Trans>
                    <NavigationBarRight>
                        <button
                            type="button"
                            aria-label={t`Settings`}
                            className="flex size-6 cursor-pointer items-center justify-center"
                            onClick={() => navigate({ to: '/security' })}
                        >
                            <SettingIcon className="size-6" />
                        </button>
                    </NavigationBarRight>
                </NavigationBar>

                <div className="flex w-full flex-1 flex-col px-4 pb-28 pt-4">
                    <p className="text-sm leading-5 text-ui-v2-text-tertiary">
                        <Trans>
                            Please select one EVM wallet and one Solana wallet for onchain features in Firefly.
                        </Trans>
                    </p>

                    {fireflyWallets.length ? (
                        <section className="mt-6">
                            <h2 className="text-sm font-medium leading-5 text-ui-v2-text-primary">
                                <Trans>Firefly wallets</Trans>
                            </h2>
                            <div className="mt-2 space-y-2">
                                {fireflyWallets.map((wallet) => (
                                    <WalletRow key={wallet.key} wallet={wallet} onToggle={handleToggle} />
                                ))}
                            </div>
                        </section>
                    ) : null}

                    {externalWallets.length ? (
                        <section className="mt-6">
                            <h2 className="text-sm font-medium leading-5 text-ui-v2-text-primary">
                                <Trans>Connect wallet</Trans>
                            </h2>
                            <div className="mt-2 space-y-2">
                                {externalWallets.map((wallet) => (
                                    <WalletRow key={wallet.key} wallet={wallet} onToggle={handleToggle} />
                                ))}
                            </div>
                        </section>
                    ) : null}
                </div>

                <div className="sticky bottom-0 w-full bg-ui-v2-surface-background px-4 pb-6 pt-2">
                    <button
                        type="button"
                        className={classNames(
                            'flex h-[52px] w-full items-center justify-center gap-2 rounded-full',
                            'bg-ui-v2-action-neutral text-base font-medium text-ui-v2-text-on-primary',
                            'duration-100 active:scale-[0.98]',
                        )}
                        onClick={() => navigate({ to: '/choose-wallet' })}
                    >
                        <AddIcon className="size-4" />
                        <Trans>Connect wallet</Trans>
                    </button>
                </div>
            </div>
        </div>
    );
}
