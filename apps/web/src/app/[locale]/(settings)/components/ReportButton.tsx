'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { UnlinkIcon } from '@dimensiondev/icons/UnlinkIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import { waitForDisconnectConfirmation } from '#/app/[locale]/(settings)/components/waitForDisconnectConfirmation.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { fireflyWalletProvider } from '#/providers/firefly/Wallet.js';
import type { FireflyWalletConnection } from '#/providers/types/Firefly.js';

interface ReportButtonProps {
    connection: FireflyWalletConnection;
}

export function ReportButton({ connection }: ReportButtonProps) {
    const [{ loading }, handleReport] = useAsyncFn(async () => {
        try {
            const confirmed = await waitForDisconnectConfirmation(connection);
            if (!confirmed) return;
            const reason = 'Disconnect';

            await fireflyWalletProvider.reportAndDeleteWallet(connection, reason);
            enqueueSuccessMessage(<Trans>Disconnected from your Firefly account</Trans>);
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to disconnect</Trans>);
            throw error;
        }
    }, [connection]);

    return (
        <IconButton
            onlyLoading
            aria-label={t`Disconnect`}
            loading={loading}
            tooltip={<Trans>Disconnect</Trans>}
            onClick={handleReport}
        >
            <UnlinkIcon width={20} height={20} className="size-5 shrink-0" />
        </IconButton>
    );
}
