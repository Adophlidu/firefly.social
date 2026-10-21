'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { toolbarActionClassName } from '#/app/[locale]/(settings)/components/ConnectionListToolbar.js';
import { openAndWaitForCloseAddWalletModal } from '#/controllers/openAddWalletModal.js';
import { openAndWaitForCloseWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { useVerifyAndBindWallet } from '#/hooks/useVerifyAndBindWallet.js';
import type { FireflyWalletConnection } from '#/providers/types/Firefly.js';

interface AddWalletButtonProps extends Omit<ClickableButtonProps, 'children'> {
    connections: FireflyWalletConnection[];
    /** if true, open the wallet modal directly */
    openWallets?: boolean;
    onSuccess?: () => void;
}

export const AddWalletButton = memo<AddWalletButtonProps>(function AddWalletButton({
    disabled = false,
    openWallets = false,
    connections,
    onSuccess,
    ref,
    ...rest
}) {
    const [, handleBind] = useVerifyAndBindWallet(connections);
    const [{ loading }, handleAddWallet] = useAsyncFn(async () => {
        if (!openWallets) {
            await openAndWaitForCloseAddWalletModal({
                connections,
            });
            onSuccess?.();
            return;
        }
        const selectedWallet = await openAndWaitForCloseWalletConnectModal({ customTitle: t`Select Wallet` });
        if (!selectedWallet) return;

        await handleBind(selectedWallet.networkType);
        onSuccess?.();
    }, [connections, openWallets, onSuccess, handleBind]);

    return (
        <ClickableButton
            {...rest}
            className={toolbarActionClassName}
            onClick={handleAddWallet}
            disabled={loading || disabled}
        >
            <AddIcon width={18} height={18} className="shrink-0" />
            {loading ? <Trans>Adding...</Trans> : <Trans>Add Wallet</Trans>}
        </ClickableButton>
    );
});
