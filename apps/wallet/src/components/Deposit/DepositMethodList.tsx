import CoinbaseIcon from '@dimensiondev/assets/brands/coinbase.svg';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { DollarCircleIcon } from '@dimensiondev/icons/DollarCircleIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

function MethodRow({
    icon,
    iconClassName,
    title,
    subtitle,
    onClick,
    disabled,
}: {
    icon: ReactNode;
    iconClassName: string;
    title: ReactNode;
    subtitle: ReactNode;
    onClick: () => void;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            disabled={disabled}
            className={classNames(
                'flex w-full cursor-pointer items-center gap-3 rounded-xl bg-ui-v2-surface-base p-2 text-left',
                'duration-100 active:scale-[0.99]',
                { 'cursor-default opacity-60': !!disabled },
            )}
            onClick={onClick}
        >
            <span
                className={classNames('flex size-10 shrink-0 items-center justify-center rounded-full', iconClassName)}
            >
                {icon}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium leading-[22px] text-ui-v2-text-primary">
                    {title}
                </span>
                <span className="block truncate text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                    {subtitle}
                </span>
            </span>
            {disabled ? (
                <LoadingIcon size={18} />
            ) : (
                <ChevronRightIcon width={16} height={16} className="shrink-0 text-ui-v2-text-tertiary" />
            )}
        </button>
    );
}

/**
 * "Select Method" list of the unified tokens-account deposit flow (Figma
 * 2938:3650): crypto QR, Coinbase transfer and fiat on-ramp. Icon glyphs and
 * the Coinbase/green fills are the design's brand marks; the crypto row rides
 * the ui-v2 action-primary token. Reads the ui-v2 tokens — mount inside a
 * `.ui-v2` scope.
 */
export const DepositMethodList = memo(function DepositMethodList({
    onSelectCrypto,
    onSelectCoinbase,
    onSelectFiat,
    isCoinbasePending,
    isFiatPending,
}: {
    onSelectCrypto: () => void;
    onSelectCoinbase: () => void;
    onSelectFiat: () => void;
    isCoinbasePending?: boolean;
    isFiatPending?: boolean;
}) {
    return (
        <div className="flex flex-col gap-3">
            <MethodRow
                icon={<WalletIcon variant="filled" className="size-6" aria-hidden />}
                iconClassName="bg-ui-v2-action-primary text-ui-v2-text-on-brand"
                title={<Trans>Deposit via Crypto</Trans>}
                subtitle={<Trans>Send from any wallet or exchange</Trans>}
                onClick={onSelectCrypto}
            />
            <MethodRow
                icon={<CoinbaseIcon className="size-4" aria-hidden />}
                iconClassName="bg-[#0052FF] text-white"
                title={<Trans>Transfer from Coinbase</Trans>}
                subtitle={<Trans>Fast transfer using Coinbase</Trans>}
                onClick={onSelectCoinbase}
                disabled={isCoinbasePending}
            />
            <MethodRow
                icon={<DollarCircleIcon variant="filled" className="size-5" aria-hidden />}
                iconClassName="bg-[linear-gradient(135deg,#10B981_0%,#059669_100%)] text-white"
                title={<Trans>Fiat On-Ramp</Trans>}
                subtitle={<Trans>Fiat deposit via bank, Apple Pay or card</Trans>}
                onClick={onSelectFiat}
                disabled={isFiatPending}
            />
        </div>
    );
});
