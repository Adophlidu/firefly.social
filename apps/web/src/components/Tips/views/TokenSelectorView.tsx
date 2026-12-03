import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { useRouter } from '@tanstack/react-router';
import { memo, useCallback } from 'react';

import { SearchTokenPanel } from '#/components/Search/SearchTokenPanel.js';
import { useTipsSenderAddress } from '#/components/Tips/hooks/useTipsSenderAddress.js';
import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { isSameTipToken } from '#/helpers/tipsFlow.js';
import type { Token } from '#/providers/types/Transfer.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export const TokenSelectorView = memo(function TokenSelectorView() {
    const router = useRouter();
    const { recipient, token: selectedToken, update } = useTipsStore();
    const { address, loading } = useTipsSenderAddress(recipient?.networkType);

    const onTokenSelected = useCallback(
        (token: Token) => {
            update({ token });
            router.history.back();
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
            <div className="flex min-h-[156px] items-center justify-center">
                <LoadingIcon />
            </div>
        );
    }

    if (!address) {
        return (
            <div className="flex flex-col">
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
        <div className="flex min-h-0 flex-1 flex-col">
            <SearchTokenPanel
                networkType={recipient.networkType}
                address={address}
                onSelected={onTokenSelected}
                isSelected={isSelected}
            />
        </div>
    );
});
