import ArrowRightIcon from '@dimensiondev/assets/arrow-right2.svg';
import { type PerpsAddress, usePerpsComputedAccountValue } from '@dimensiondev/perps-react';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { Link, useNavigate } from '@tanstack/react-router';
import { type MouseEvent, useCallback } from 'react';

import { formatPerpsHomeBalance } from '#/components/Perps/formatPerpsHomeBalance.js';
import { capturePerpsWalletEventAndWait } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useCachedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';

export function PerpsEntry({ className }: { className?: string }) {
    const navigate = useNavigate();
    const { evmAddress, isLoading: isWalletAddressesLoading } = useCachedWalletAddresses();
    const hasEvmAddress = Boolean(evmAddress);
    const { accountValue, isQueryPending } = usePerpsComputedAccountValue(evmAddress as PerpsAddress | undefined, {
        enabled: hasEvmAddress,
    });
    const portfolioText = formatPerpsHomeBalance({
        accountOpened: Boolean(accountValue && Number(accountValue) > 0),
        portfolioValue: accountValue,
    });
    const isLoadingSection = isWalletAddressesLoading || (hasEvmAddress && isQueryPending);
    const handleOpenPerps = useCallback(
        async (event: MouseEvent<HTMLAnchorElement>) => {
            event.preventDefault();

            try {
                await capturePerpsWalletEventAndWait(WalletTelemetryEventId.PERPS_ACCOUNT_OPEN_SUCCESS, {});
            } finally {
                await navigate({
                    to: '/perps',
                    search: { openId: 'wallet-home', accountOpenTracked: 'true' },
                });
            }
        },
        [navigate],
    );

    return (
        <Link
            to="/perps"
            search={{ openId: 'wallet-home', accountOpenTracked: 'true' }}
            onClick={(event) => void handleOpenPerps(event)}
            className={classNames(
                'flex w-full items-center justify-between duration-100 active:scale-[0.99]',
                className,
            )}
        >
            <span className="flex min-w-0 items-center">
                <span className="text-base font-semibold leading-6 text-main">
                    <Trans>Perps</Trans>
                </span>
                <ArrowRightIcon width={20} height={20} className="shrink-0 text-second" />
            </span>
            {isLoadingSection ? (
                <div className="h-6 w-10 shrink-0 animate-pulse rounded-full bg-lightBg" />
            ) : (
                <span className="shrink-0 text-right text-sm font-semibold leading-[14px] text-main">
                    {portfolioText}
                </span>
            )}
        </Link>
    );
}
