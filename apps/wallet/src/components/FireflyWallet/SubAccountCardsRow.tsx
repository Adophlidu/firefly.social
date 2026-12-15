import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { AddCircleIcon } from '@dimensiondev/icons/AddCircleIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useNavigate } from '@tanstack/react-router';
import { memo, type ReactNode, useCallback } from 'react';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { MaskedValue } from '#/components/FireflyWallet/MaskedValue.js';
import { resolveSubAccountChipValue } from '#/components/FireflyWallet/subAccountChipValue.js';
import { isCardsEnabled } from '#/helpers/cards/isCardsEnabled.js';
import { capturePerpsWalletEventAndWait } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useAccountActions } from '#/hooks/useAccountActions.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';

interface SubAccountCardProps {
    label: ReactNode;
    /**
     * null → account not activated: plus affordance routing to its deposit flow.
     * undefined → still loading: skeleton.
     */
    value: string | null | undefined;
    disabled?: boolean;
    onClick: () => void;
    /** Fixed-width chip of the horizontal scroller (four chips, Figma 1238:36207). */
    compact?: boolean;
}

const SubAccountCard = memo(function SubAccountCard({ label, value, disabled, onClick, compact }: SubAccountCardProps) {
    return (
        <button
            type="button"
            disabled={disabled}
            className={cn(
                'flex min-w-0 cursor-pointer flex-col gap-2 bg-ui-v2-surface-base px-2 py-1.5 text-left duration-100 hover:bg-ui-v2-surface-elevated active:scale-[0.99] disabled:pointer-events-none',
                compact ? 'w-[100px] shrink-0 snap-start rounded-[10px]' : 'w-full rounded-lg',
            )}
            onClick={onClick}
        >
            <span className="flex items-center justify-between gap-1">
                <span
                    className={cn(
                        'truncate',
                        compact ? 'text-[11px] leading-[14px] text-third' : 'text-xs leading-[14px] text-second',
                    )}
                >
                    {label}
                </span>
                {value !== null && value !== undefined ? (
                    <ChevronRightIcon width={14} height={14} className="shrink-0 text-third" />
                ) : null}
            </span>
            {value === null ? (
                <AddCircleIcon variant="filled" className="size-4 text-main" />
            ) : value === undefined ? (
                <Skeleton className="h-4 w-14 rounded" />
            ) : (
                <MaskedValue
                    className={cn(
                        'truncate font-semibold text-main',
                        compact ? 'font-mono text-[13px] leading-4' : 'text-medium leading-4',
                    )}
                >
                    {value}
                </MaskedValue>
            )}
        </button>
    );
});

/**
 * Tokens / Predictions / Perps cards under the quick actions (Figma 2290:3131). The Cards chip
 * (FW-8222) sits before Perps (FW-8481); with four chips the row turns into a horizontal scroller
 * of fixed-width chips (Figma 1238:36207).
 */
export const SubAccountCardsRow = memo(function SubAccountCardsRow({ className }: { className?: string }) {
    const navigate = useNavigate();
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;
    const cardsEnabled = isCardsEnabled();
    const { perAccount, activated, loading } = useTotalPortfolioValue();
    const { openDeposit } = useAccountActions();

    const openAccount = useCallback(
        (account: PortfolioAccount) => {
            // Plus affordance always opens the account's QR crypto deposit — never
            // the swap-based flow useOpenBetDeposit falls back to (predictions).
            // Cards has no plus state: its Portfolio page handles an empty or missing
            // account itself (FW-8222).
            if (account !== 'cards' && !activated[account]) {
                openDeposit(account);
                return;
            }
            void (async () => {
                if (account === 'perps') {
                    // Preserve the perps-entry open telemetry the deleted PerpsEntry fired.
                    await capturePerpsWalletEventAndWait(WalletTelemetryEventId.PERPS_ACCOUNT_OPEN_SUCCESS, {});
                }

                switch (account) {
                    case 'tokens':
                        navigate({ to: '/tokens' });
                        return;
                    case 'predictions':
                        navigate({ to: '/bet' });
                        return;
                    case 'perps':
                        navigate({ to: '/perps' });
                        return;
                    case 'cards':
                        navigate({ to: '/cards' });
                        return;
                }
            })();
        },
        [activated, navigate, openDeposit],
    );

    const chips: Array<{ account: PortfolioAccount; label: ReactNode }> = [
        { account: 'tokens', label: <Trans>Tokens</Trans> },
        { account: 'predictions', label: <Trans>Predictions</Trans> },
        ...(cardsEnabled ? [{ account: 'cards' as const, label: <Trans>Cards</Trans> }] : []),
        ...(perpsEnabled ? [{ account: 'perps' as const, label: <Trans>Perps</Trans> }] : []),
    ];
    // Up to three chips share the row as a grid; four scroll horizontally.
    const scrollable = chips.length > 3;

    return (
        <div
            className={cn(
                'w-full gap-2 px-4 pb-2 pt-4',
                scrollable
                    ? 'no-scrollbar flex snap-x scroll-px-4 overflow-x-auto'
                    : chips.length === 3
                      ? 'grid grid-cols-3'
                      : 'grid grid-cols-2',
                className,
            )}
        >
            {chips.map(({ account, label }) => {
                // Cards has no plus state, so its chip always counts as activated.
                const isActivated = account === 'cards' || activated[account];
                return (
                    <SubAccountCard
                        key={account}
                        label={label}
                        value={resolveSubAccountChipValue(loading[account], isActivated, perAccount[account])}
                        // Until activation is known, a click could send an opened account to its deposit flow.
                        disabled={loading[account] ? !isActivated : false}
                        onClick={() => openAccount(account)}
                        compact={scrollable}
                    />
                );
            })}
        </div>
    );
});
