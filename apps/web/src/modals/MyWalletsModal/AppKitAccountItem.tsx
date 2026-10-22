import EvmIcon from '@dimensiondev/assets/evm.svg';
import SolanaIcon from '@dimensiondev/assets/solana.svg';
import { ConnectionSource, NetworkType } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { type AppKitNetwork, mainnet, solana } from '@reown/appkit/networks';
import {
    ConnectionController as CoreConnectionController,
    ConnectorController as CoreConnectorController,
} from '@reown/appkit-controllers';
import type { FunctionComponent, SVGAttributes } from 'react';

import { Image } from '#/components/Image.js';
import { appkit } from '#/configs/appkit.js';
import { PRIVY_CONNECTOR_ID } from '#/constants/privy.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import type { AppKitAccount } from '#/hooks/useAppKitAccounts.js';
import type { ChainNamespace } from '#/types/utility.js';

const IconMap: Record<ChainNamespace, FunctionComponent<SVGAttributes<SVGElement>>> = {
    eip155: EvmIcon,
    solana: SolanaIcon,
    bip122: WalletIcon,
    polkadot: WalletIcon,
    cosmos: WalletIcon,
    sui: WalletIcon,
    ton: WalletIcon,
    stacks: WalletIcon,
    tron: WalletIcon,
    stellar: WalletIcon,
};

export function AppKitAccountItem({
    address,
    network,
    namespace,
    connected,
    walletIcon,
    connection,
    source,
    ensName,
    onOpenPrivy,
    ...rest
}: AppKitAccount & {
    ensName?: string;
    onOpenPrivy?: () => void;
}) {
    const Icon = IconMap[namespace] || WalletIcon;

    const [{ loading }, onConnectionClick] = useAsyncFn(async () => {
        try {
            appkit.updateRemoteFeatures({ multiWallet: true });

            if (!connected && !connection && source === ConnectionSource.Privy) {
                const connectors = CoreConnectorController.state.connectors;
                const privyConnector = connectors.find((c) => c.id === PRIVY_CONNECTOR_ID);
                const connector = privyConnector?.connectors?.find((c) => c.chain === namespace);
                if (connector) {
                    await runInSafeAsync(() => CoreConnectionController.connectExternal(connector, namespace));
                }
                onOpenPrivy?.();
                return;
            }

            if (connected || !connection) {
                const appkitNetwork =
                    connection?.caipNetwork ||
                    (network === NetworkType.Solana ? solana : network === NetworkType.Ethereum ? mainnet : null);
                if (appkitNetwork) {
                    await appkit.switchNetwork(appkitNetwork as AppKitNetwork);
                }
                if (source === ConnectionSource.Privy) {
                    onOpenPrivy?.();
                    return;
                }

                await appkit.open({ view: 'Account' });
                return;
            }

            await CoreConnectionController.switchConnection({
                connection,
                address,
                namespace,
                closeModalOnConnect: false,
            });
            if (source === ConnectionSource.Privy) {
                onOpenPrivy?.();
                return;
            }
        } catch (error) {
            enqueueErrorMessage(t`Failed to switch wallet.`);
        }
    }, [address, connection, connected, namespace, network, source, onOpenPrivy]);

    return (
        <ClickableButton
            key={address}
            className="flex h-10 w-full items-center justify-between gap-2 px-2 text-main"
            onClick={onConnectionClick}
            disabled={loading}
        >
            <Icon className="shrink-0" width={20} height={20} />
            {walletIcon ? (
                <Image src={walletIcon.trim()} alt="" className="size-5 shrink-0 rounded" width={20} height={20} />
            ) : null}
            <span className="min-w-0 flex-1 truncate text-left">{ensName || formatAddress(address, 4)}</span>
            {rest.isLoading || loading ? (
                <LoadingIcon size="md" />
            ) : connected ? (
                <CircleCheckboxIcon size={20} checked />
            ) : (
                <TransferIcon width={20} height={20} />
            )}
        </ClickableButton>
    );
}
