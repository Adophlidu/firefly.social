import NoDataIllustration from '@dimensiondev/assets/wallet-empty.svg';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { ChainIcon } from '#/components/ChainIcon.js';
import { sendChainName } from '#/helpers/send/sendChainName.js';
import type { Token } from '#/providers/types/Transfer.js';

/**
 * "Select Network" list of the Send flow (Figma 2290:5224 / 2365:4366): the
 * chain variants of the picked token as flat rows, with the per-chain balance
 * on the right when `showBalances` is set. Reads the ui-v2 tokens — mount
 * inside a `.ui-v2` scope.
 */
export const SendNetworkList = memo(function SendNetworkList({
    variants,
    showBalances,
    onSelect,
}: {
    variants: Token[];
    /** The tokens account shows holdings; the whitelisted accounts show plain rows. */
    showBalances?: boolean;
    onSelect: (token: Token) => void;
}) {
    const [keyword, setKeyword] = useState('');

    const keywordLower = keyword.trim().toLowerCase();
    const filtered = keywordLower
        ? variants.filter((variant) =>
              sendChainName(variant.chainId, variant.chain).toLowerCase().includes(keywordLower),
          )
        : variants;

    return (
        <div className="flex flex-1 flex-col gap-3 overflow-hidden">
            <div className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-ui-v2-surface-base px-2.5">
                <SearchIcon width={20} height={20} className="size-5 shrink-0 text-ui-v2-text-primary" aria-hidden />
                <input
                    type="search"
                    value={keyword}
                    placeholder={t`Search network`}
                    className="h-full min-w-0 flex-1 border-0 bg-transparent text-medium font-medium text-ui-v2-text-primary outline-none placeholder:text-ui-v2-text-disabled focus:ring-0"
                    onChange={(event) => setKeyword(event.target.value)}
                />
            </div>
            <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
                {filtered.length ? (
                    filtered.map((variant) => (
                        <button
                            key={`${variant.chainId}-${variant.id}`}
                            type="button"
                            className="flex w-full cursor-pointer items-center gap-2.5 py-3 text-left"
                            onClick={() => onSelect(variant)}
                        >
                            <ChainIcon chainId={variant.chainId} icon={variant.chainLogoUrl} size={40} />
                            <span className="min-w-0 flex-1 truncate text-medium font-semibold leading-[22px] text-ui-v2-text-primary">
                                {sendChainName(variant.chainId, variant.chain)}
                            </span>
                            {showBalances ? (
                                <span className="flex shrink-0 flex-col items-end">
                                    <span className="font-mono text-medium font-medium leading-[22px] text-ui-v2-text-primary">
                                        {formatTokenItemAmount(variant.amount)}
                                    </span>
                                    <span className="font-mono text-small font-medium leading-4 text-ui-v2-text-tertiary">
                                        ${renderShrankPrice(formatPrice(String(variant.usdValue)) ?? '-')}
                                    </span>
                                </span>
                            ) : null}
                        </button>
                    ))
                ) : (
                    <NoResultsFallback
                        size="md"
                        illustration={NoDataIllustration}
                        message={<Trans>No networks found</Trans>}
                    />
                )}
            </div>
        </div>
    );
});
