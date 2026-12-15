import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { Badge } from '@dimensiondev/ui/Badge';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { multipliedBy } from '@dimensiondev/web3/numbers';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { TokenIcon } from '#/components/TokenIcon.js';
import { formatHoldingUSD } from '#/helpers/formatHoldingUSD.js';
import type { Token } from '#/providers/types/Transfer.js';

interface TokenItemProps extends ClickableButtonProps {
    token: Pick<
        Token,
        | 'price'
        | 'amount'
        | 'custom'
        | 'name'
        | 'balance'
        | 'symbol'
        | 'id'
        | 'logoUrl'
        | 'chainLogoUrl'
        | 'chainId'
        | 'decimals'
    >;
    disableChainIcon?: boolean;
    secondaryText?: ReactNode;
    withArrow?: boolean;
    /** Badge next to the symbol, e.g. the send list's Multichain tag. */
    tag?: ReactNode;
    /** `portfolio`: Figma 2344:3159 token row — 40px icon, 15px texts. */
    variant?: 'default' | 'portfolio';
}

export function TokenItem({
    className,
    token,
    disableChainIcon,
    withArrow,
    tag,
    variant = 'default',
    ...props
}: TokenItemProps) {
    const isPortfolio = variant === 'portfolio';
    const usdRaw = multipliedBy(token.price, token.amount).toString();
    const usd = formatPrice(usdRaw);
    // Portfolio lists display sub-cent holdings (including unpriced/zero-price
    // positive balances) as "<$0.01" instead of formatPrice's subscript notation or "$0".
    const portfolioUsd = isPortfolio ? formatHoldingUSD(usdRaw, token.amount) : null;
    const balance = formatTokenItemAmount(token.amount);
    const secondaryText = props.secondaryText ?? (
        <>
            {balance} {token.symbol || '-'}
        </>
    );

    return (
        <ClickableButton
            key={token.id}
            className={cn(
                'flex w-full items-center justify-between gap-2 rounded-lg py-3 font-bold text-lightMain',
                className,
            )}
            enablePropagate
            {...props}
        >
            <div className={cn('flex min-w-0 flex-1 items-center', isPortfolio ? 'gap-x-3' : 'gap-x-4')}>
                <TokenIcon
                    size={isPortfolio ? 40 : 36}
                    badgeSize={16}
                    className="shrink-0"
                    chainId={token.chainId}
                    icon={token.logoUrl}
                    badgeIcon={disableChainIcon ? undefined : token.chainLogoUrl}
                    symbol={token.symbol}
                    name={token.name}
                />
                <div className="w-full min-w-0 text-left">
                    <div
                        className={cn(
                            'flex w-full items-center justify-start truncate',
                            isPortfolio ? 'h-[22px] leading-[22px]' : 'h-5 leading-5',
                        )}
                    >
                        <span
                            className={cn(
                                'min-w-0 truncate font-semibold',
                                isPortfolio ? 'h-[22px] text-medium' : 'h-5 text-sm',
                            )}
                        >
                            {token.name}
                        </span>
                        {token.custom ? (
                            <Badge className="ml-2.5">
                                <Trans>Added</Trans>
                            </Badge>
                        ) : null}
                        {tag ? <Badge className="ml-2.5">{tag}</Badge> : null}
                        {withArrow ? <ChevronDownIcon className="ml-1 shrink-0" width={16} height={16} /> : null}
                    </div>
                    <div
                        className={cn(
                            'w-full font-medium text-second',
                            isPortfolio ? 'text-sm leading-5' : 'text-xs leading-3',
                        )}
                    >
                        {secondaryText}
                    </div>
                </div>
            </div>
            <div className="flex flex-col items-end justify-center font-medium">
                <span className={isPortfolio ? 'text-medium font-semibold leading-[22px] text-main' : undefined}>
                    {portfolioUsd ?? (usd ? <>${renderShrankPrice(usd)}</> : '-')}
                </span>
            </div>
        </ClickableButton>
    );
}
