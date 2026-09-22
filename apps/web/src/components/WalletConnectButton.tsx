'use client';

import WalletIcon from '@dimensiondev/assets/wallet.svg';
import { ClickOrigin, NetworkType } from '@dimensiondev/enums';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { delay } from '@dimensiondev/utils/delay';
import { getChainIcon } from '@dimensiondev/web3/chains/getChainIcon';
import { solana as solanaMainnetChain } from '@dimensiondev/web3/chains/sol';
import { Trans } from '@lingui/react/macro';
import { compact } from 'lodash-es';
import { memo, useMemo } from 'react';
import { mainnet } from 'viem/chains';

import { Image } from '#/components/Image.js';
import { openMyWalletsModal } from '#/controllers/openMyWalletsModal.js';
import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { useWalletAccountAll } from '#/hooks/useAccountByNetwork.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';

interface WalletConnectButtonProps extends ClickableButtonProps {
    iconOnly?: boolean;
}

const IconMap: Record<NetworkType, string | undefined> = {
    [NetworkType.Ethereum]: getChainIcon(mainnet.id),
    [NetworkType.Solana]: getChainIcon(solanaMainnetChain.id),
};

export const WalletConnectButton = memo<WalletConnectButtonProps>(function WalletConnectButton({
    className,
    iconOnly = false,
    ...rest
}) {
    const isLogin = useIsLoginFirefly();
    const { ethereum, solana } = useWalletAccountAll();
    const { sidebarOpen, updateSidebarOpen } = useNavigatorState();
    const { isAuthorized, wallets } = useFireflyWalletStore();

    const privyConnected = isLogin && isAuthorized;
    const connectedNetworks = useMemo(
        () =>
            compact([
                ethereum.isConnected || (privyConnected && wallets.ethereum.length > 0) ? NetworkType.Ethereum : null,
                solana.isConnected || (privyConnected && wallets.solana.length > 0) ? NetworkType.Solana : null,
            ]),
        [privyConnected, solana.isConnected, ethereum.isConnected, wallets.solana.length, wallets.ethereum.length],
    );

    const button = (
        <ClickableButton
            className={classNames(
                'flex items-center text-main',
                iconOnly
                    ? 'size-10 justify-center rounded-xl border border-line bg-lightBg shadow-sm hover:bg-bg focus-visible:bg-bg'
                    : 'h-10 gap-3 whitespace-nowrap rounded-lg bg-lightBg px-4 text-lg leading-6',
                className,
            )}
            aria-label={iconOnly ? 'My Wallets' : undefined}
            onClick={async () => {
                if (sidebarOpen) {
                    updateSidebarOpen(false);
                    await delay(300);
                }
                if (connectedNetworks.length) {
                    openMyWalletsModal();
                } else {
                    openWalletConnectModal({
                        origin: ClickOrigin.NavBar,
                    });
                }
            }}
            {...rest}
        >
            {iconOnly ? (
                <WalletIcon width={20} height={20} />
            ) : !connectedNetworks.length ? (
                <>
                    <WalletIcon width={20} height={20} />
                    <Trans>Connect Wallet</Trans>
                </>
            ) : (
                <>
                    <Trans>My Wallets</Trans>
                    <div className="flex">
                        {connectedNetworks.map((networkType, index) => {
                            const iconUrl = IconMap[networkType];
                            return iconUrl ? (
                                <Image
                                    key={networkType}
                                    className={classNames('size-5 rounded-full', {
                                        '-ml-1': index > 0,
                                    })}
                                    style={{ zIndex: connectedNetworks.length - index }}
                                    width={20}
                                    height={20}
                                    src={iconUrl}
                                    alt={networkType}
                                />
                            ) : null;
                        })}
                    </div>
                </>
            )}
        </ClickableButton>
    );

    return iconOnly ? (
        <Tooltip content={<Trans>My Wallets</Trans>} placement="right">
            {button}
        </Tooltip>
    ) : (
        button
    );
});
