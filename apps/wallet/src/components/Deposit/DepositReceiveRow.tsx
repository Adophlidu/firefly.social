import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { TokenIcon } from '#/components/TokenIcon.js';

interface DepositReceiveRowProps {
    chainId: number;
    icon?: string;
    symbol: string;
    name: string;
    title?: ReactNode;
    subtitle: ReactNode;
    amountText: string;
    isAmountLoading?: boolean;
    disableBadge?: boolean;
    iconClassName?: string;
    contentClassName?: string;
    className?: string;
}

export function DepositReceiveRow({
    chainId,
    icon,
    symbol,
    name,
    title,
    subtitle,
    amountText,
    isAmountLoading = false,
    disableBadge = false,
    iconClassName,
    contentClassName,
    className,
}: DepositReceiveRowProps) {
    return (
        <div className={classNames('flex h-[60px] w-full items-center', className)}>
            <TokenIcon
                size={36}
                badgeSize={16}
                className={classNames('shrink-0', iconClassName)}
                badgeClassName="bg-white"
                disableBadge={disableBadge}
                chainId={chainId}
                icon={icon}
                symbol={symbol}
                name={name}
            />
            <div className={classNames('ml-4 flex w-full min-w-0 flex-col justify-start text-left', contentClassName)}>
                <div className="h-5 w-full truncate text-sm font-semibold">{title ?? <Trans>Receive</Trans>}</div>
                <div className="w-full text-xs font-medium leading-3 text-second">{subtitle}</div>
            </div>
            {isAmountLoading ? (
                <div className="ml-auto h-5 w-10 animate-pulse bg-lightBg" />
            ) : (
                <div className="ml-auto text-sm font-semibold">{amountText || '-'}</div>
            )}
        </div>
    );
}
