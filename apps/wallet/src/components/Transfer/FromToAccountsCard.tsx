import { TransferVerticalIcon } from '@dimensiondev/icons/TransferVerticalIcon';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { AccountSelectorCard } from '#/components/AccountSelectorCard.js';
import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import type { TransferFromToken } from '#/hooks/transfer/accounts/types.js';

interface Props {
    from: PortfolioAccount;
    to: PortfolioAccount | null;
    onOpenFromPicker: () => void;
    onOpenToPicker: () => void;
    onSwapDirection: () => void;
    fromToken: TransferFromToken | null;
    isFromTokenLoading: boolean;
    /** Opens the From account's token picker. */
    onPickFromToken: () => void;
    /** Whether the From account has a picker; without one the pill on the To side is a plain label. */
    canPickFromToken: boolean;
    amountInputProps: React.InputHTMLAttributes<HTMLInputElement>;
    /** `0` in the token-amount input mode, `$0` otherwise. */
    amountPlaceholder?: string;
    availableCaption: ReactNode;
    toBalanceCaption: ReactNode;
    /** Right-aligned preview of what the To account receives. */
    receiveText: ReactNode;
}

function TokenPill({
    token,
    isLoading,
    selectable,
    onClick,
}: {
    token: TransferFromToken | null;
    isLoading: boolean;
    selectable: boolean;
    onClick: () => void;
}) {
    if (isLoading || !token) {
        return <Skeleton className="h-10 w-28 rounded-full" />;
    }
    const content = (
        <>
            <TokenIcon
                size={28}
                badgeSize={13}
                chainId={token.chainId}
                icon={token.logoUrl}
                symbol={token.symbol}
                name={token.name}
            />
            <span className="max-w-24 truncate text-base font-semibold text-ui-v2-text-primary">{token.symbol}</span>
        </>
    );
    if (!selectable) {
        return (
            <span className="flex h-10 items-center gap-2 rounded-full bg-ui-v2-surface-elevated px-2">{content}</span>
        );
    }
    return (
        <button
            type="button"
            className="flex h-10 cursor-pointer items-center gap-2 rounded-full bg-ui-v2-surface-elevated px-2 duration-100 hover:bg-ui-v2-border-subtle active:scale-95"
            onClick={onClick}
        >
            {content}
        </button>
    );
}

/**
 * The From/To card stack of the unified Transfer page (Figma 2290:3870,
 * 2365:4029, 2365:4105): the Tokens account carries the token pill on whichever
 * side it sits — its own token as From, the token a withdraw delivers as To,
 * selectable when the From account has a picker — the direction-swap button
 * straddles the seam, and an unchosen To renders the `-` / `Balance: -` empty
 * state. Reads the ui-v2 tokens — mount inside a `.ui-v2` scope.
 */
export const FromToAccountsCard = memo(function FromToAccountsCard({
    from,
    to,
    onOpenFromPicker,
    onOpenToPicker,
    onSwapDirection,
    fromToken,
    isFromTokenLoading,
    onPickFromToken,
    canPickFromToken,
    amountInputProps,
    amountPlaceholder = '$0',
    availableCaption,
    toBalanceCaption,
    receiveText,
}: Props) {
    // Figma's Geist Mono amount: 40px/48px semibold, borderless input.
    const amountClassName =
        'min-w-0 flex-1 appearance-none border-none bg-transparent text-right font-mono text-[40px] font-semibold leading-[48px] text-ui-v2-text-primary outline-none focus:border-transparent focus:outline-none focus:ring-0 placeholder:text-ui-v2-text-disabled focus:placeholder:text-transparent';

    return (
        <div className="relative flex flex-col gap-3">
            <AccountSelectorCard
                label={<Trans>From</Trans>}
                account={from}
                onOpenPicker={onOpenFromPicker}
                caption={availableCaption}
            >
                <div className="flex items-center justify-between gap-3">
                    {from === 'tokens' ? (
                        <TokenPill
                            token={fromToken}
                            isLoading={isFromTokenLoading}
                            selectable={canPickFromToken}
                            onClick={onPickFromToken}
                        />
                    ) : null}
                    <input
                        {...amountInputProps}
                        autoComplete="off"
                        inputMode="decimal"
                        placeholder={amountPlaceholder}
                        aria-label="Transfer amount"
                        className={amountClassName}
                    />
                </div>
            </AccountSelectorCard>

            <button
                type="button"
                aria-label="Swap direction"
                disabled={to === null}
                className={cn(
                    'absolute left-1/2 top-1/2 z-10 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full p-1',
                    'border-2 border-ui-v2-border-subtle bg-ui-v2-surface-base text-ui-v2-text-primary duration-100 active:scale-95',
                    to === null ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                )}
                onClick={onSwapDirection}
            >
                <TransferVerticalIcon className="size-6" aria-hidden />
            </button>

            <AccountSelectorCard
                label={<Trans>To</Trans>}
                account={to}
                onOpenPicker={onOpenToPicker}
                caption={toBalanceCaption}
            >
                <div className="flex min-h-12 items-center justify-between gap-3">
                    {to === 'tokens' ? (
                        <TokenPill
                            token={fromToken}
                            isLoading={isFromTokenLoading}
                            selectable={canPickFromToken}
                            onClick={onPickFromToken}
                        />
                    ) : null}
                    <span
                        className={cn(
                            'min-w-0 flex-1 truncate text-right font-mono text-[40px] font-semibold leading-[48px]',
                            to === null || !receiveText ? 'text-ui-v2-text-disabled' : 'text-ui-v2-text-primary',
                        )}
                    >
                        {to === null ? '-' : (receiveText ?? (to === 'tokens' ? '0' : '$0'))}
                    </span>
                </div>
            </AccountSelectorCard>
        </div>
    );
});
