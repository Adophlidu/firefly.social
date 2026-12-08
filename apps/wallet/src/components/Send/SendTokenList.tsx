import NoDataIllustration from '@dimensiondev/assets/wallet-empty.svg';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { Badge } from '@dimensiondev/ui/Badge';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { isGreaterThanOrEqualTo, isLessThan } from '@dimensiondev/web3/numbers';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo, useState } from 'react';

import { SmallAssetsToggle } from '#/components/FireflyWallet/tabs/SmallAssetsToggle.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import type { AggregatedSendToken } from '#/helpers/send/aggregateSendTokens.js';

/**
 * "Select Token" list of the Send flow (Figma 2290:5048 / 2365:4274): the same
 * pill search and flat rows as the deposit picker, with the account's summed
 * holdings on the right when `showBalances` is set. Reads the ui-v2 tokens —
 * mount inside a `.ui-v2` scope.
 */
export const SendTokenList = memo(function SendTokenList({
    tokens,
    showBalances,
    onSelect,
    keyword: controlledKeyword,
    onKeywordChange,
}: {
    tokens: AggregatedSendToken[];
    /** The tokens account shows holdings; the whitelisted accounts show plain rows. */
    showBalances?: boolean;
    onSelect: (token: AggregatedSendToken) => void;
    /** Controlled keyword; a page that merges remote search results owns it. */
    keyword?: string;
    onKeywordChange?: (keyword: string) => void;
}) {
    const [internalKeyword, setInternalKeyword] = useState('');
    const [showSmall, setShowSmall] = useState(false);
    const keyword = controlledKeyword ?? internalKeyword;
    const setKeyword = onKeywordChange ?? setInternalKeyword;

    const keywordLower = keyword.trim().toLowerCase();
    const filtered = useMemo(
        () =>
            keywordLower
                ? tokens.filter((token) =>
                      [token.symbol, token.name, ...token.variants.map((variant) => String(variant.id))].some((field) =>
                          field.toLowerCase().includes(keywordLower),
                      ),
                  )
                : tokens,
        [keywordLower, tokens],
    );

    const { visibleTokens, canExpand } = useMemo(() => {
        if (!showBalances || keywordLower) {
            return { visibleTokens: filtered, canExpand: false };
        }
        const highValue = filtered.filter((token) => isGreaterThanOrEqualTo(token.usdValue, 1));
        const lowValue = filtered.filter((token) => isLessThan(token.usdValue, 1));
        const expandable = highValue.length > 0 && lowValue.length > 0;
        return {
            visibleTokens: expandable && !showSmall ? highValue : filtered,
            canExpand: expandable,
        };
    }, [filtered, keywordLower, showBalances, showSmall]);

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
                {visibleTokens.length ? (
                    <>
                        {visibleTokens.map((token) => (
                            <button
                                key={`${token.networkType}-${token.symbol.toLowerCase()}`}
                                type="button"
                                className="flex w-full cursor-pointer items-center gap-2.5 py-3 text-left"
                                onClick={() => onSelect(token)}
                            >
                                <TokenIcon
                                    size={40}
                                    badgeSize={16}
                                    badgeClassName="ui-v2-token-badge"
                                    icon={token.logoUrl}
                                    symbol={token.symbol}
                                    name={token.name}
                                    networkType={token.networkType}
                                    chainId={token.variants.length === 1 ? token.variants[0].chainId : undefined}
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="flex items-center gap-1">
                                        <span className="truncate text-medium font-semibold leading-[22px] text-ui-v2-text-primary">
                                            {token.symbol}
                                        </span>
                                        {token.variants.length > 1 ? (
                                            <Badge>
                                                <Trans>Multichain</Trans>
                                            </Badge>
                                        ) : null}
                                    </span>
                                    <span className="block truncate text-small font-medium leading-4 text-ui-v2-text-tertiary">
                                        {token.name}
                                    </span>
                                </span>
                                {showBalances ? (
                                    <span className="flex shrink-0 flex-col items-end">
                                        <span className="font-mono text-medium font-medium leading-[22px] text-ui-v2-text-primary">
                                            {formatTokenItemAmount(token.amount)}
                                        </span>
                                        <span className="font-mono text-small font-medium leading-4 text-ui-v2-text-tertiary">
                                            {formatTokenUSD(String(token.usdValue), { minDisplay: 0.01 })}
                                        </span>
                                    </span>
                                ) : null}
                            </button>
                        ))}
                        {canExpand ? (
                            <SmallAssetsToggle
                                className="mx-0 self-start"
                                showSmall={showSmall}
                                onToggle={() => setShowSmall((prev) => !prev)}
                            />
                        ) : null}
                    </>
                ) : (
                    <NoResultsFallback
                        size="md"
                        illustration={NoDataIllustration}
                        message={<Trans>No tokens found</Trans>}
                    />
                )}
            </div>
        </div>
    );
});
