import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useNavigate } from '@tanstack/react-router';
import { BigNumber } from 'bignumber.js';
import { useSetAtom } from 'jotai';
import { memo, useCallback, useMemo, useState } from 'react';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { type AccountPickerOption, AccountPickerSheet } from '#/components/FireflyWallet/AccountPickerSheet.js';
import { QuickActionIcon, type QuickActionName } from '#/components/FireflyWallet/QuickActionIcon.js';
import { isCardsEnabled } from '#/helpers/cards/isCardsEnabled.js';
import { formatPortfolioUSD } from '#/helpers/formatPortfolioUSD.js';
import { iconPlayingHandlers } from '#/helpers/iconPlayingHandlers.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useAccountActions } from '#/hooks/useAccountActions.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';
import { resetSwapWalletContext } from '#/store/swap/swapState.js';

type QuickAction = QuickActionName;

// FW-8222: Cards comes last (Figma 1238:36626); its Send is the Cards withdraw screen.
const ACCOUNTS: PortfolioAccount[] = ['tokens', 'predictions', 'perps', 'cards'];

function accountLabel(account: PortfolioAccount): React.ReactNode {
    switch (account) {
        case 'tokens':
            return <Trans>Tokens Account</Trans>;
        case 'predictions':
            return <Trans>Predictions Account</Trans>;
        case 'perps':
            return <Trans>Perps Account</Trans>;
        case 'cards':
            return <Trans>Cards Account</Trans>;
    }
}

function QuickActionButton({
    label,
    name,
    onClick,
}: {
    label: React.ReactNode;
    name: QuickActionName;
    onClick: () => void;
}) {
    // Drives the one-shot hover motion of the QuickActionIcon inside the button (see
    // QuickActionIcon.css).
    const iconPlaying = iconPlayingHandlers<HTMLButtonElement>('quick-action-icon');
    return (
        <button
            type="button"
            className="flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1.5 duration-100 active:scale-95"
            onClick={onClick}
            {...iconPlaying}
        >
            {/* Figma surface/brand + text/on-brand (theme-dependent: dark uses #7c67e0/#f3f2ff). */}
            <span className="flex size-12 items-center justify-center rounded-full bg-[#6B56D6] text-[#E9E7FF] dark:bg-[#7C67E0] dark:text-[#F3F2FF] md:size-14">
                <QuickActionIcon name={name} />
            </span>
            <span className="whitespace-nowrap text-xs font-medium leading-4 text-main">{label}</span>
        </button>
    );
}

/**
 * Quick actions row of the wallets home: Deposit/Send open the account picker,
 * Transfer follows the Jira default pair, Swap keeps the legacy handler.
 */
export const QuickActions = memo(function QuickActions({ className }: { className?: string }) {
    const navigate = useNavigate();
    const resetSwapCtx = useSetAtom(resetSwapWalletContext);
    const [pickerAction, setPickerAction] = useState<Extract<QuickAction, 'deposit' | 'send'> | null>(null);

    const { openDeposit, openSend, openTransfer } = useAccountActions();
    const { perAccount, loading, hasError } = useTotalPortfolioValue();

    const accountOptions = useMemo<AccountPickerOption[]>(() => {
        return ACCOUNTS.filter((account) => account !== 'cards' || isCardsEnabled()).map((account) => {
            // Only show a balance or disable a Send row once that account's balance
            // actually loaded: a still-loading or failed fetch must never look like $0.
            const isUnavailable = loading[account] || hasError[account];
            return {
                account,
                label: accountLabel(account),
                balance: isUnavailable ? undefined : formatPortfolioUSD(perAccount[account]),
                disabled:
                    !isUnavailable && pickerAction === 'send' ? new BigNumber(perAccount[account]).lt(0.01) : false,
            };
        });
    }, [hasError, loading, perAccount, pickerAction]);

    const startSend = useCallback(
        (account: PortfolioAccount) => {
            captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_SEND_CLICK, {});
            openSend(account);
        },
        [openSend],
    );

    const handleSelect = useCallback(
        (account: PortfolioAccount) => {
            if (pickerAction === 'deposit') openDeposit(account);
            else if (pickerAction === 'send') startSend(account);
        },
        [openDeposit, pickerAction, startSend],
    );

    const handleSwap = useCallback(() => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_SWAP_CLICK, {});
        resetSwapCtx();
        navigate({ to: '/swap' });
    }, [navigate, resetSwapCtx]);

    const actions: Array<{ id: QuickAction; label: React.ReactNode }> = [
        { id: 'deposit', label: <Trans>Deposit</Trans> },
        { id: 'transfer', label: <Trans>Transfer</Trans> },
        { id: 'send', label: <Trans>Send</Trans> },
        { id: 'swap', label: <Trans>Swap</Trans> },
    ];

    return (
        <div className={cn('flex w-full items-start justify-between gap-2 px-4', className)}>
            {actions.map(({ id, label }) => (
                <QuickActionButton
                    key={id}
                    label={label}
                    name={id}
                    onClick={() => {
                        if (id === 'deposit' || id === 'send') setPickerAction(id);
                        else if (id === 'transfer') openTransfer();
                        else handleSwap();
                    }}
                />
            ))}
            <AccountPickerSheet
                open={pickerAction !== null}
                onClose={() => setPickerAction(null)}
                title={
                    pickerAction === 'deposit' ? (
                        <Trans>Select Deposit Account</Trans>
                    ) : pickerAction === 'send' ? (
                        <Trans>Select Withdraw Account</Trans>
                    ) : (
                        <Trans>Select Account</Trans>
                    )
                }
                options={accountOptions}
                onSelect={handleSelect}
            />
        </div>
    );
});
