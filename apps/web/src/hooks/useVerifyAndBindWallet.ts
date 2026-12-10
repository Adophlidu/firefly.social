import { NetworkType, WalletSource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { t } from '@lingui/core/macro';
import { first } from 'lodash-es';

import { queryClient } from '#/configs/queryClient.js';
import { FetchError } from '#/constants/error.js';
import { openBindConflictModal } from '#/controllers/openBindConflictModal.js';
import { openAndWaitForCloseMyWalletsModal } from '#/controllers/openMyWalletsModal.js';
import { enqueueMessageFromError, enqueueSuccessMessage, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';
import {
    captureAccountBindConflictEvent,
    captureAccountBindSuccessEvent,
} from '#/providers/telemetry/captureAccountEvent.js';
import type { BindWalletResponse, FireflyWalletConnection } from '#/providers/types/Firefly.js';
import { verifyAndBindWallet } from '#/services/verifyAndBindWallet.js';

export function useVerifyAndBindWallet(
    connections: FireflyWalletConnection[],
    onSuccess?: (response?: BindWalletResponse['data']) => void,
    onError?: (error: Error) => void,
) {
    return useAsyncFn(
        async (network: NetworkType) => {
            let attemptedAddress: string | undefined;
            try {
                let isPrivyConnected = false;
                const result = await verifyAndBindWallet(network, (address: string) => {
                    attemptedAddress = address;
                    const existedConnection = connections.find((connection) =>
                        isSameAddress(connection.address, address),
                    );
                    if (!existedConnection) return false;
                    if (existedConnection.source === WalletSource.Privy) {
                        isPrivyConnected = true;
                        return true;
                    }
                    const addressName = first(existedConnection.ens) || formatAddress(address, 8);
                    enqueueWarningMessage(t`${addressName} is already connected.`);
                    onError?.(new Error(`Already connected address name = ${addressName}.`));
                    return true;
                });
                if (!result) {
                    if (isPrivyConnected) {
                        enqueueWarningMessage(t`Please switch the wallet you want to connect`);
                        openAndWaitForCloseMyWalletsModal();
                        return;
                    }
                    onError?.(new Error('This address type is not supported'));
                    return;
                }
                // v3 writes synchronously — one refetch surfaces the new wallet.
                await queryClient.refetchQueries({ queryKey: queryMyAllConnections.queryKey });
                captureAccountBindSuccessEvent('Wallet');
                enqueueSuccessMessage(t`Wallet added successfully`);
                onSuccess?.(result);
            } catch (error) {
                if (error instanceof Error && error.message.toLowerCase().includes('already bound')) {
                    captureAccountBindConflictEvent('Wallet', 'submit');
                    openBindConflictModal({
                        source: 'Wallet',
                        accountLabel: attemptedAddress ? formatAddress(attemptedAddress, 8) : undefined,
                        lookup: attemptedAddress
                            ? network === NetworkType.Solana
                                ? { solanaAddress: attemptedAddress }
                                : { walletAddress: attemptedAddress.toLowerCase() }
                            : undefined,
                    });
                    onError?.(error);
                    throw error;
                }

                const messageFromError = error instanceof FetchError ? error.text : '';
                enqueueMessageFromError(error, messageFromError || t`Failed to add wallet`);
                onError?.(new Error('Failed to add wallet'));
                throw error;
            }
        },
        [connections, onSuccess, onError],
    );
}
