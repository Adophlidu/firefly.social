'use client';

import FireflyLogo from '@dimensiondev/assets/firefly.round.svg';
import { WalletSource } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { WalletCheckIcon } from '@dimensiondev/icons/WalletCheckIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddressEthereum, formatAddressSolana } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';

import { DisconnectBindAddressButton } from '#/app/[locale]/(settings)/components/DisconnectBindAddressButton.js';
import { PrimaryButton } from '#/app/[locale]/(settings)/components/PrimaryButton.js';
import { ReportButton } from '#/app/[locale]/(settings)/components/ReportButton.js';
import { resolveConnectionPlatform } from '#/helpers/resolveConnectionPlatform.js';
import type { FireflyWalletConnection } from '#/providers/types/Firefly.js';

interface WalletItemProps {
    noAction?: boolean;
    connection: FireflyWalletConnection;
}

export function WalletItem({ connection, noAction = false }: WalletItemProps) {
    const isMPCWallet = connection.source === WalletSource.Particle || connection.source === WalletSource.Privy;
    const isConnected = 'isDefault' in connection && connection.isConnected;
    // Firefly wallets cannot be unlinked; `canDisconnect` is the backend's own answer
    // and is absent on API versions that predate it.
    const canDisconnect = isConnected && !isMPCWallet && connection.canDisconnect !== false;

    const isMedium = useIsMedium();
    const addressSize = isMedium ? 8 : 4;

    const Icon = isMPCWallet ? FireflyLogo : !connection.canReport ? WalletCheckIcon : WalletIcon;

    return (
        <motion.li
            layoutId={`${connection.platform}-${connection.address}`}
            className="flex h-[60px] w-full items-center gap-3 px-3 text-medium"
        >
            {!noAction ? (
                <>
                    {isConnected ? (
                        <PrimaryButton
                            platform={resolveConnectionPlatform(connection.platform)}
                            platformId={connection.address}
                            isDefault={connection.isDefault}
                            tooltipContent={
                                connection.isDefault ? (
                                    <Trans>Primary wallet</Trans>
                                ) : (
                                    <Trans>Set as primary wallet</Trans>
                                )
                            }
                        />
                    ) : null}
                    {!connection.isConnected ? (
                        <Tooltip
                            placement="top"
                            content={
                                <Trans>
                                    It is wallet retrieved from public verifiable data registries or our entity
                                    algorithm. Please add this wallet to set as primary wallet.
                                </Trans>
                            }
                        >
                            <AlertCircleIcon width={20} height={20} className="size-5 shrink-0 text-second" />
                        </Tooltip>
                    ) : null}
                </>
            ) : null}
            <Icon className="shrink-0" width={24} height={24} />
            <div className="flex min-w-0 flex-1 flex-col text-left">
                {connection.ens?.[0] ? (
                    <span className="flex items-center text-base font-bold text-main">{connection.ens[0]}</span>
                ) : null}
                <div
                    className={cn(
                        'flex items-center gap-1',
                        connection.ens?.[0] ? 'text-second' : 'font-semibold text-main',
                    )}
                >
                    {/* Already middle-ellipsized, so it must not lose its tail: phones get the shorter
                        head/tail, and a block (not flex) span shows a real ellipsis as a last resort. */}
                    <span className="min-w-0 truncate">
                        {connection.platform === 'eth'
                            ? formatAddressEthereum(connection.address, addressSize)
                            : connection.platform === 'solana'
                              ? formatAddressSolana(connection.address, addressSize)
                              : connection.address}
                    </span>
                    <CopyTextButton text={connection.address} className="text-second" />
                </div>
            </div>
            {noAction ? null : (
                <>
                    {connection.canReport ? (
                        <ReportButton connection={connection} />
                    ) : (
                        <>{canDisconnect ? <DisconnectBindAddressButton connection={connection} /> : null}</>
                    )}
                </>
            )}
        </motion.li>
    );
}
