import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans } from '@lingui/react/macro';

import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';

interface Props {
    proxyAddress?: string;
}

/** The call to action of the empty bet lists: opens trending markets in the host app. */
export function BetExploreMarketsButton({ proxyAddress }: Props) {
    return (
        <ActionButton
            className="w-[319px] max-w-full flex-none"
            onClick={() => {
                captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_EXPLORE_BETS_OPEN_SUCCESS, {
                    proxy_wallet_address: proxyAddress ?? '',
                });
                iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
                    path: '/prediction/category/trending',
                });
            }}
        >
            <Trans>Explore markets</Trans>
        </ActionButton>
    );
}
