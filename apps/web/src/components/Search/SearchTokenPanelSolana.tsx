'use client';

import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { isGreaterThan, isLessThan } from '@dimensiondev/web3/numbers';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo, useState } from 'react';

import { SearchContentPanel } from '#/components/Search/SearchContentPanel.js';
import { TokenItem } from '#/components/Tips/TokenItem.js';
import { getHiddenTokenKey } from '#/helpers/resolveTokenHoldersTarget.js';
import { useHiddenTokens } from '#/hooks/useHiddenTokens.js';
import { useSolanaTokens } from '#/hooks/useSolanaTokens.js';
import type { Token } from '#/providers/types/Transfer.js';

interface SearchSolanaTokenPanelProps {
    address: string;
    onSelected?: (selected: Token) => void;
    isSelected?: (item: Token) => boolean;
}

function getTokenItem(token: Token) {
    return <TokenItem key={token.id} token={token} disableChainIcon />;
}

export const SearchTokenPanelSolana = memo<SearchSolanaTokenPanelProps>(function SearchSolanaTokenPanelSolana({
    address,
    onSelected,
    isSelected,
}) {
    const [showSmall, setShowSmall] = useState(false);

    const { data: tokens, isLoading } = useSolanaTokens(address);
    const { hiddenKeys } = useHiddenTokens();

    const [keyword, setKeyword] = useState('');
    const visibleTokens = useMemo(() => {
        const kw = keyword.toLowerCase();
        return (tokens || []).filter(
            (token) =>
                [token.name, token.symbol, token.id].some((value) => value.toLowerCase().includes(kw)) &&
                // Hidden tokens are filtered at render time — the shared token cache stays untouched.
                !hiddenKeys.has(getHiddenTokenKey(token.chainId, token.id)),
        );
    }, [tokens, keyword, hiddenKeys]);
    // Derived during render, never via setState: a setState inside useMemo re-ran on every
    // render whenever a dependency was referentially unstable and tripped React error #301.
    const canExpand = useMemo(
        () =>
            visibleTokens.some((token) => isGreaterThan(token.usdValue, 1)) &&
            visibleTokens.some((token) => isLessThan(token.usdValue, 1)),
        [visibleTokens],
    );
    const filteredTokens =
        showSmall || !canExpand ? visibleTokens : visibleTokens.filter((token) => isGreaterThan(token.usdValue, 1));

    return (
        <SearchContentPanel<Token, unknown>
            isLoading={isLoading}
            placeholder={t`Search token`}
            showFilter={false}
            keyword={keyword}
            onSearch={setKeyword}
            data={filteredTokens}
            itemRenderer={(token) => getTokenItem(token)}
            onSelected={onSelected}
            listKey={(token) => token.id}
            isSelected={isSelected}
        >
            {canExpand ? (
                <ClickableButton
                    className="mt-2 flex w-full items-center justify-center gap-0.5 rounded-lg py-2 text-sm font-bold text-highlight hover:bg-lightBg"
                    onClick={() => setShowSmall((prev) => !prev)}
                >
                    <span>
                        {showSmall ? (
                            <Trans>Hide tokens with small balances</Trans>
                        ) : (
                            <Trans>Show more tokens with small balances</Trans>
                        )}
                    </span>
                    <ChevronUpIcon width={20} height={20} className={showSmall ? '' : 'rotate-180'} />
                </ClickableButton>
            ) : null}
        </SearchContentPanel>
    );
});
