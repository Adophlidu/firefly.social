'use client';

import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { formatTokenAddress } from '@dimensiondev/web3/utils';
import { memo } from 'react';

import { Image } from '#/components/Image.js';
import { Link } from '#/components/Link.js';
import { bedStead } from '#/fonts/bedStead/index.js';
import { resolveTokenPageUrl } from '#/helpers/resolveTokenPageUrl.js';
import type { RWAToken } from '#/providers/types/Firefly.js';

interface SearchableRWATokenItemProps {
    token: RWAToken;
}

function parseFiniteNumber(value: string | null | undefined) {
    if (value === null || value === undefined || value === '') return null;
    const result = Number(value);
    return Number.isFinite(result) ? result : null;
}

export const SearchableRWATokenItem = memo<SearchableRWATokenItemProps>(function SearchableRWATokenItem({ token }) {
    const marketCap = parseFiniteNumber(token.market_cap);
    const priceChange = parseFiniteNumber(token.price_change_24h);
    const tokenPageUrl = resolveTokenPageUrl({
        identity: token.token_contract_address,
        chainId: token.chain_id,
    });

    return (
        <Link
            className="flex min-h-[76px] items-center gap-3 border-b border-line px-4 py-3 hover:bg-bg"
            href={tokenPageUrl}
        >
            <TokenIcon
                className="size-11 shrink-0 rounded-full"
                size={44}
                badgeSize={20}
                chainId={token.chain_id}
                address={token.token_contract_address}
                icon={token.logo_url ?? undefined}
                name={token.token_name ?? undefined}
            />
            <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-1 text-base font-semibold leading-6 text-lightMain">
                    <span className="shrink-0">{token.token_symbol}</span>
                    {token.issue_logo_url ? (
                        <Image
                            src={token.issue_logo_url}
                            className="size-[15px] shrink-0 rounded-full object-cover"
                            alt={token.issuer ?? ''}
                            width={15}
                            height={15}
                        />
                    ) : null}
                    {token.issuer ? (
                        <span className="truncate text-sm font-medium text-second">{token.issuer}</span>
                    ) : null}
                </div>
                <div className="flex min-w-0 items-center gap-1 text-sm leading-5 text-second">
                    <span className="truncate">{token.token_name}</span>
                    <span className="shrink-0 text-third">｜</span>
                    <span
                        className={classNames('shrink-0 text-third', bedStead.className)}
                        title={token.token_contract_address}
                    >
                        {formatTokenAddress(token.token_contract_address)}
                    </span>
                </div>
            </div>
            <div className="flex shrink-0 flex-col items-end justify-center">
                <span className="font-inter text-base font-semibold leading-6 text-lightMain">
                    {marketCap === null || marketCap <= 0 ? '--' : formatMarketCap(marketCap, 1, '$')}
                </span>
                {priceChange === null ? (
                    <span className="text-sm leading-5 text-third">--</span>
                ) : (
                    <data
                        value={priceChange}
                        className={classNames('font-inter text-sm font-medium leading-5', {
                            'text-success': priceChange >= 0,
                            'text-danger': priceChange < 0,
                        })}
                    >
                        {priceChange === 0 ? null : priceChange > 0 ? '↑ ' : '↓ '}
                        {Math.abs(priceChange).toFixed(2)}%
                    </data>
                )}
            </div>
        </Link>
    );
});
