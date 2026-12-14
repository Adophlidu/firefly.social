import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback } from 'react';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { useAccountActions } from '#/hooks/useAccountActions.js';

interface Props {
    /** Sub-account whose page hosts the pair; Transfer anchors from this account. */
    account: PortfolioAccount;
    /** Host path the Explore button opens (e.g. `/explore/tokens`). */
    explorePath: string;
    /** Runs before Explore navigates (e.g. the account's own telemetry). */
    onExplore?: () => void;
    className?: string;
}

/** Transfer + Explore pill pair in the footer of the sub-account portfolio cards. */
export const TransferExploreButtons = memo(function TransferExploreButtons({
    account,
    explorePath,
    onExplore,
    className,
}: Props) {
    const { openTransfer } = useAccountActions();

    const openExplore = useCallback(() => {
        onExplore?.();
        iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, { path: explorePath });
    }, [explorePath, onExplore]);

    return (
        <div className={cn('grid w-full grid-cols-2 gap-3', className)}>
            <button
                type="button"
                className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#14171A] text-[#EAEDF0] duration-100 active:scale-[0.98] dark:bg-main dark:text-primaryBottom"
                onClick={() => openTransfer(account)}
            >
                <TransferIcon width={14} height={14} />
                <span className="text-sm font-medium">
                    <Trans>Transfer</Trans>
                </span>
            </button>
            <button
                type="button"
                className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#EAEDF0] text-main duration-100 active:scale-[0.98] dark:bg-lightBg"
                onClick={openExplore}
            >
                <SearchIcon width={14} height={14} />
                <span className="text-sm font-medium">
                    <Trans>Explore</Trans>
                </span>
            </button>
        </div>
    );
});
