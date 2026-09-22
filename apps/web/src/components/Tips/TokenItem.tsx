'use client';

import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { multipliedBy } from '@dimensiondev/web3/numbers';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { Trans } from '@lingui/react/macro';

import { TokenIcon } from '#/components/Tips/TokenIcon.js';
import type { Token as RawToken } from '#/hooks/useCustomFungibleTokens.js';

type Token = Pick<
    RawToken,
    | 'price'
    | 'amount'
    | 'custom'
    | 'name'
    | 'balance'
    | 'symbol'
    | 'id'
    | 'logo_url'
    | 'chainLogoUrl'
    | 'chainId'
    | 'decimals'
>;

interface TokenItemProps extends ClickableButtonProps {
    token: Token;
    disableChainIcon?: boolean;
}

export function TokenItem({ className, token, disableChainIcon, ...props }: TokenItemProps) {
    const usd = formatPrice(multipliedBy(token.price, token.amount).toString());
    const balance = formatTokenItemAmount(token.amount);

    return (
        <ClickableButton
            key={token.id}
            className={classNames(
                'flex w-full items-center justify-between rounded-lg px-3 py-2 font-bold text-lightMain',
                className,
            )}
            enablePropagate
            {...props}
        >
            <div className="flex min-w-0 flex-1 items-center gap-x-4">
                <TokenIcon
                    className="shrink-0"
                    badgeClassName="bg-white"
                    disableChainIcon={disableChainIcon}
                    token={token}
                />
                <div className="w-full min-w-0 text-left">
                    <div className="h-5 w-full truncate leading-5">
                        <span>{token.name}</span>
                        {token.custom ? (
                            <span className="ml-2.5 inline-block h-5 rounded bg-lightBg px-2 text-xs font-medium leading-5 text-second">
                                <Trans>Added</Trans>
                            </span>
                        ) : null}
                    </div>
                    <div className="w-full text-[13px] font-normal leading-[18px] text-second">
                        {balance} {token.symbol || '-'}
                    </div>
                </div>
            </div>
            <div className="flex flex-col items-end justify-center font-medium">
                <span>{usd ? <>${renderShrankPrice(usd)}</> : '-'}</span>
            </div>
        </ClickableButton>
    );
}
