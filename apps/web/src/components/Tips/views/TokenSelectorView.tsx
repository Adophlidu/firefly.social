import { NetworkType } from '@dimensiondev/enums';
import { useAsync } from '@dimensiondev/hooks/useAsync';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { useRouter } from '@tanstack/react-router';
import { memo, useCallback } from 'react';
import { useConnection } from 'wagmi';

import { SearchTokenPanel } from '#/components/Search/SearchTokenPanel.js';
import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { resolveNetworkProvider } from '#/helpers/resolveNetworkProvider.js';
import { isSameTipToken, TipsRoutePath } from '#/helpers/tipsFlow.js';
import { useSolanaWalletProvider } from '#/hooks/useSolanaWalletProvider.js';
import type { Token } from '#/providers/types/Transfer.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export const TokenSelectorView = memo(function TokenSelectorView() {
    const router = useRouter();
    const { recipient, token: selectedToken, update } = useTipsStore();
    const networkType = recipient?.networkType;
    const evmAccount = useConnection();
    const solanaWallet = useSolanaWalletProvider();
    const connectedAccount =
        networkType === NetworkType.Solana ? solanaWallet?.publicKey?.toBase58() : evmAccount.address;

    const { value: address, loading } = useAsync(async () => {
        if (!networkType) return;
        const account = await resolveNetworkProvider(networkType).getAccount();
        return account || connectedAccount;
    }, [networkType, connectedAccount]);

    const onTokenSelected = useCallback(
        (token: Token) => {
            update({ token });
            router.navigate({ to: TipsRoutePath.AMOUNT });
        },
        [router, update],
    );

    const isSelected = useCallback(
        (item: Token) => !!selectedToken && isSameTipToken(item, selectedToken),
        [selectedToken],
    );

    if (!recipient) return null;

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center">
                <LoadingIcon />
            </div>
        );
    }

    if (!address) {
        return (
            <div className="flex h-full flex-col justify-end">
                <ActionButton
                    className="flex-none"
                    onClick={() => {
                        openWalletConnectModal({ networkType: recipient.networkType });
                    }}
                >
                    <Trans>Connect Wallet</Trans>
                </ActionButton>
            </div>
        );
    }

    return (
        <div className="h-full">
            <SearchTokenPanel
                networkType={recipient.networkType}
                address={address}
                onSelected={onTokenSelected}
                isSelected={isSelected}
            />
        </div>
    );
});
