'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { openAndWaitForCloseAddWalletModal } from '#/controllers/openAddWalletModal.js';
import { openAndWaitForCloseWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { useVerifyAndBindWallet } from '#/hooks/useVerifyAndBindWallet.js';
import type { FireflyWalletConnection } from '#/providers/types/Firefly.js';

interface AddWalletButtonProps extends Omit<IconButtonProps, 'children' | 'tooltip'> {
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
        <IconButton
            {...rest}
            ref={ref}
            className={cn('inline-flex size-7 shrink-0 items-center justify-center p-0 text-main', rest.className)}
            tooltip={<Trans>Add Wallet</Trans>}
            aria-label={t`Add Wallet`}
            onlyLoading
            loading={loading}
            loadingSize={28}
            onClick={handleAddWallet}
            disabled={disabled}
        >
            <AddIcon width={28} height={28} className="size-7 shrink-0" />
        </IconButton>
    );
});
