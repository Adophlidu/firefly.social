import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { multipliedBy } from '@dimensiondev/web3/numbers';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { Trans } from '@lingui/react/macro';

import type { DepositPayTokenDisplay } from '#/components/Deposit/types.js';
import { TokenIcon } from '#/components/TokenIcon.js';

interface DepositPayTokenRowProps {
    token: DepositPayTokenDisplay | null;
    isLoading?: boolean;
    isBalanceLoading?: boolean;
    onSelect?: () => void;
    className?: string;
}

export function DepositPayTokenRow({
    token,
    isLoading = false,
    isBalanceLoading = false,
    onSelect,
    className,
}: DepositPayTokenRowProps) {
    if (isLoading || !token) {
        return (
            <div className={cn('flex h-[60px] w-full items-center gap-3', className)}>
                <Skeleton className="size-9 rounded-full" />
                <div className="flex-1">
                    <Skeleton className="h-5 w-[50px]" />
                    <Skeleton className="mt-1 h-3 w-[100px]" />
                </div>
                <Skeleton className="h-5 w-7" />
            </div>
        );
    }

    const rowClassName = cn(
        'flex h-[60px] w-full items-center gap-3',
        onSelect ? 'cursor-pointer' : undefined,
        className,
    );

    const content = (
        <>
            <TokenIcon
                size={36}
                badgeSize={16}
                className="shrink-0"
                chainId={token.chainId}
                icon={token.logoUrl}
                symbol={token.symbol}
                name={token.name}
            />
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                    <span className="text-sm font-semibold text-main">{token.name}</span>
                    {onSelect ? <ChevronDownIcon width={16} height={16} /> : null}
                </div>
                {isBalanceLoading ? (
                    <Skeleton className="h-[14px] w-8" />
                ) : (
                    <span className="text-xs font-medium text-second">
                        <Trans>
                            {formatTokenItemAmount(token.balance ?? '0')} {token.symbol} in your Firefly wallet
                        </Trans>
                    </span>
                )}
            </div>
            {isBalanceLoading ? (
                <Skeleton className="h-5 w-7" />
            ) : (
                <span className="shrink-0 text-sm font-semibold text-main">
                    {token.balance ? formatTokenUSD(multipliedBy(token.balance, token.price ?? 0).toString()) : '$0'}
                </span>
            )}
        </>
    );

    if (onSelect) {
        return (
            <div className={rowClassName} onClick={onSelect}>
                {content}
            </div>
        );
    }

    return <div className={rowClassName}>{content}</div>;
}
