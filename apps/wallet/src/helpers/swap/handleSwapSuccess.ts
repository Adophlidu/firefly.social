import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { solana } from '@dimensiondev/web3/chains/sol';
import { getBlockExplorersURL } from '@dimensiondev/web3/utils/getBlockExplorersURL';
import { t } from '@lingui/core/macro';

import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import type { SwapAnalyticsParams } from '#/helpers/swap/buildSwapAnalyticsParams.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { uploadSwapTx } from '#/helpers/swap/uploadSwapTx.js';
import type { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';

export interface HandleSwapSuccessParams {
    hash: string;
    chainId: number;
    isCrossChain: boolean;
    isSolana: boolean;
    toastId: string;
    analyticsParams: SwapAnalyticsParams;
    endpoint: SwapEndpoint;
    refetchBalances: () => void;
    isIntent?: boolean;
}

export async function handleSwapSuccess(params: HandleSwapSuccessParams): Promise<void> {
    const {
        hash,
        chainId,
        isCrossChain,
        isSolana,
        toastId,
        analyticsParams,
        endpoint,
        refetchBalances,
        isIntent = false,
    } = params;
    const txUrl = isIntent ? null : getBlockExplorersURL(isSolana ? solana.id : chainId, hash, 'tx');

    enqueueSuccessMessage(isIntent ? t`Your order has been submitted.` : t`Your transaction has been completed.`, {
        toastId,
        ...(txUrl
            ? {
                  action: {
                      label: t`View`,
                      onClick: () => window.open(txUrl, '_blank', 'noopener,noreferrer'),
                  },
              }
            : {}),
    });
    refetchBalances();

    captureWalletTelemetryEvent(
        isCrossChain ? WalletTelemetryEventId.BRIDGE_SUCCESS : WalletTelemetryEventId.SWAP_SUCCESS,
        {
            ...analyticsParams,
            tx_hash: hash,
        },
    );

    await uploadSwapTx(endpoint, chainId, hash, isCrossChain, isIntent);
    iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
        path: `/tx/${chainId}/${hash}?polling=true${isIntent ? '&intent=true' : ''}`,
    });
}
