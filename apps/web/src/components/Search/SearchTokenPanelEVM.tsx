'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { ChainIcon } from '@dimensiondev/ui/ChainIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { chains, visibleChains } from '@dimensiondev/web3/chains/eth';
import { isGreaterThan, isLessThan } from '@dimensiondev/web3/numbers';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { orderBy, uniq } from 'lodash-es';
import { memo, useCallback, useMemo, useState } from 'react';

import { SearchContentPanel } from '#/components/Search/SearchContentPanel.js';
import { TokenItem } from '#/components/Tips/TokenItem.js';
import { getHiddenTokenKey } from '#/helpers/resolveTokenHoldersTarget.js';
import type { Token } from '#/hooks/useCustomFungibleTokens.js';
import { useEvmTokens } from '#/hooks/useEvmTokens.js';
import { useHiddenTokens } from '#/hooks/useHiddenTokens.js';

interface SearchTokenPanelProps {
    address: string;
    validChainIds?: number[];
    onSelected?: (selected: Token) => void;
    isSelected?: (item: Token) => boolean;
}

function getTokenItem(token: Token) {
    return <TokenItem key={token.id} token={token} />;
}

export const SearchTokenPanelEVM = memo<SearchTokenPanelProps>(function SearchTokenPanelEVM({
    address,
    validChainIds = visibleChains.map((chain) => chain.id),
    onSelected,
    isSelected,
}) {
    const [showSmall, setShowSmall] = useState(false);
    const isMedium = useIsMedium('max');
    const { tokens: allTokens, isLoading } = useEvmTokens(address, validChainIds);
    const { hiddenKeys } = useHiddenTokens();
    // Hidden tokens are filtered at render time — the shared multi-chain cache stays
    // untouched, and chains left with no visible token drop out of the chain filter.
    const tokens = useMemo(
        () => allTokens.filter((token) => !hiddenKeys.has(getHiddenTokenKey(token.chainId, token.id))),
        [allTokens, hiddenKeys],
    );
    const chainIds = useMemo(() => {
        return orderBy(uniq(tokens.map((token) => token.chainId)), (chainId) => {
            const index = validChainIds.findIndex((id) => id === chainId);
            return index === -1 ? Number.MAX_SAFE_INTEGER : index;
        }).filter((chainId) => validChainIds.includes(chainId));
    }, [tokens, validChainIds]);

    const getChainItem = useCallback(
        (chainId: number, isTag?: boolean) => {
            const chain = chains.find((chain) => chain.id === chainId);

            return (
                <div className="flex items-center gap-2">
                    {chain ? (
                        <>
                            <ChainIcon chainId={chainId} size={20} />
                            {isMedium && isTag ? null : <span>{chain.name}</span>}
                        </>
                    ) : (
                        `${chainId}`
                    )}
                </div>
            );
        },
        [isMedium],
    );

    const allChainsLabel = (
        <div className="flex items-center gap-2">
            {chainIds.length ? (
                <div className="flex -space-x-1.5">
                    {chainIds.slice(0, 3).map((id) => (
                        <ChainIcon key={id} chainId={id} size={20} className="ring-2 ring-primaryBottom" />
                    ))}
                </div>
            ) : null}
            <span>
                <Trans>All chains</Trans>
            </span>
        </div>
    );

    const [chainId, setChainId] = useState<number>();
    const [keyword, setKeyword] = useState('');

    const filteredTokens: Token[] = useMemo(() => {
        const kw = keyword.toLocaleLowerCase();
        return tokens.filter((token) => {
            return (
                [token.name, token.symbol, token.id].some((value) => value.toLowerCase().includes(kw)) &&
                (!chainId || token.chainId === chainId)
            );
        });
    }, [chainId, keyword, tokens]);
    const canExpand = useMemo(() => {
        // When filtering by chain or searching, show every matching token (incl. <$1),
        // matching the wallet home behavior. Otherwise a small-value token the user is
        // looking for stays hidden behind the toggle (FW-7873).
        if (keyword || chainId) return false;
        return (
            filteredTokens.some((token) => isGreaterThan(token.usdValue, 1) && !token.custom) &&
            filteredTokens.some((token) => isLessThan(token.usdValue, 1) && !token.custom)
        );
    }, [filteredTokens, keyword, chainId]);

    const data =
        showSmall || !canExpand
            ? filteredTokens
            : filteredTokens.filter((token) => (token.custom ? true : isGreaterThan(token.usdValue, 1)));

    return (
        <SearchContentPanel<Token, number>
            isLoading={isLoading}
            placeholder={t`Search token`}
            filterProps={{
                placeholder: allChainsLabel,
                data: chainIds,
                itemRenderer: (chainId, isTag) => getChainItem(chainId, isTag),
                isSelected: (item, current) => item === current,
                selected: chainId,
                onSelected: setChainId,
            }}
            keyword={keyword}
            onSearch={setKeyword}
            data={data}
            itemRenderer={getTokenItem}
            onSelected={onSelected}
            listKey={(token) => `${token.id}-${token.chainId}`}
            isSelected={isSelected}
        >
            {canExpand ? (
                <ClickableButton
                    className="mt-2 flex w-full items-center justify-center gap-0.5 rounded-lg py-2 text-sm font-bold text-highlight hover:bg-lightBg"
                    onClick={() => setShowSmall((prev) => !prev)}
                >
                    <span>
                        {showSmall ? <Trans>Hide assets &lt; 1 USD</Trans> : <Trans>Show assets &lt; 1 USD</Trans>}
                    </span>
                    <ChevronUpIcon width={20} height={20} className={showSmall ? '' : 'rotate-180'} />
                </ClickableButton>
            ) : null}
        </SearchContentPanel>
    );
});
