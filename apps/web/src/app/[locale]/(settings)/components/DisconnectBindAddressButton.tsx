'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { WalletSource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { UnlinkIcon } from '@dimensiondev/icons/UnlinkIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import {
    getRelatedProfiles,
    waitForDisconnectConfirmation,
} from '#/app/[locale]/(settings)/components/waitForDisconnectConfirmation.js';
import { enqueueErrorMessage, enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveConnectionPlatform } from '#/helpers/resolveConnectionPlatform.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { disconnectAccount } from '#/providers/firefly/endpoint/disconnectAccount.js';
import type { FireflyWalletConnection } from '#/providers/types/Firefly.js';
import { removeAccountsByProfiles } from '#/services/account.js';

interface DisconnectBindAddressButtonProps {
    connection: FireflyWalletConnection;
}

export function DisconnectBindAddressButton({ connection }: DisconnectBindAddressButtonProps) {
    const { data: { connected = EMPTY_LIST } = {}, isLoading } = useAllConnections();
    const [{ loading }, disconnectWallet] = useAsyncFn(async () => {
        try {
            const disconnectedConnections = connected.filter(
                (x) => x.source !== WalletSource.Particle && x.address !== connection.address,
            );
            if (disconnectedConnections.length <= 0) {
                enqueueErrorMessage(
                    <Trans>
                        Failed to disconnect. Please leave at least 1 account or wallet address connected to keep your
                        immersive experience in Firefly.
                    </Trans>,
                );
                return;
            }

            const confirmed = await waitForDisconnectConfirmation(connection);
            if (!confirmed) return;

            await disconnectAccount(connection.address, resolveConnectionPlatform(connection.platform));

            const profiles = await getRelatedProfiles(connection);
            if (profiles.length) await removeAccountsByProfiles(profiles);
            enqueueSuccessMessage(<Trans>Disconnected from your Firefly account</Trans>);
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to disconnect</Trans>);
            throw error;
        }
    }, [connected, connection]);

    return (
        <IconButton
            onlyLoading
            aria-label={t`Disconnect`}
            loading={loading || isLoading}
            tooltip={<Trans>Disconnect</Trans>}
            onClick={disconnectWallet}
        >
            <UnlinkIcon width={20} height={20} className="size-5 shrink-0" />
        </IconButton>
    );
}
