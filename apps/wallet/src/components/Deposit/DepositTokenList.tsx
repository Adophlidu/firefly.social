import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { Badge } from '@dimensiondev/ui/Badge';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import NoDataIllustration from '#/assets/firefly-wallet/no-data.svg';
import { ChainIcon } from '#/components/ChainIcon.js';
import { Image } from '#/components/Image.js';
import type { AggregatedDepositToken } from '#/helpers/deposit/depositSupportedTokens.js';

function TokenLogo({ icon, symbol }: { icon: string; symbol: string }) {
    return (
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full">
            {icon ? (
                <Image unoptimized src={icon} alt={symbol} className="size-full object-cover" />
            ) : (
                <span className="text-xs font-bold text-ui-v2-text-primary">{symbol.slice(0, 3)}</span>
            )}
        </span>
    );
}

/**
 * "Select Token" list of the Predictions/Perps deposit flow (Figma 2290:5367):
 * a pill search field over flat, uncarded rows. A token whitelisted on several
 * networks carries a Multichain tag; a single-network one carries its chain
 * badge on the logo. Reads the ui-v2 tokens — mount inside a `.ui-v2` scope.
 */
export const DepositTokenList = memo(function DepositTokenList({
    tokens,
    onSelect,
}: {
    tokens: AggregatedDepositToken[];
    onSelect: (token: AggregatedDepositToken) => void;
}) {
    const [keyword, setKeyword] = useState('');

    const filtered = keyword
        ? tokens.filter((token) =>
              [token.token_symbol, token.token_name, token.token_address].some((field) =>
                  field.toLowerCase().includes(keyword.trim().toLowerCase()),
              ),
          )
        : tokens;

    return (
        <div className="flex flex-1 flex-col gap-3 overflow-hidden">
            <div className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-ui-v2-surface-base px-2.5">
                <SearchIcon width={20} height={20} className="size-5 shrink-0 text-ui-v2-text-primary" aria-hidden />
                <input
                    type="search"
                    value={keyword}
                    placeholder={t`Search token or contract`}
                    className="h-full min-w-0 flex-1 border-0 bg-transparent text-medium font-medium text-ui-v2-text-primary outline-none placeholder:text-ui-v2-text-disabled focus:ring-0"
                    onChange={(event) => setKeyword(event.target.value)}
                />
            </div>
            <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
                {filtered.length ? (
                    filtered.map((token) => (
                        <button
                            key={token.token_symbol.toLowerCase()}
                            type="button"
                            className="flex w-full cursor-pointer items-center gap-2.5 py-3 text-left"
                            onClick={() => onSelect(token)}
                        >
                            <span className="relative shrink-0">
                                <TokenLogo icon={token.token_icon} symbol={token.token_symbol} />
                                {token.chain_ids.length === 1 ? (
                                    <ChainIcon
                                        chainId={token.chain_ids[0]}
                                        icon={token.chain_icon}
                                        size={16}
                                        className="absolute -bottom-0.5 -right-0.5"
                                    />
                                ) : null}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-1">
                                    <span className="truncate text-medium font-semibold leading-[22px] text-ui-v2-text-primary">
                                        {token.token_symbol}
                                    </span>
                                    {token.chain_ids.length > 1 ? (
                                        <Badge>
                                            <Trans>Multichain</Trans>
                                        </Badge>
                                    ) : null}
                                </span>
                                <span className="block truncate text-small font-medium leading-4 text-ui-v2-text-tertiary">
                                    {token.token_name}
                                </span>
                            </span>
                        </button>
                    ))
                ) : (
                    <NoResultsFallback
                        icon={<NoDataIllustration width={120} height={96} className="text-third" />}
                        className="mt-8"
                        message={<Trans>No tokens found</Trans>}
                    />
                )}
            </div>
        </div>
    );
});
