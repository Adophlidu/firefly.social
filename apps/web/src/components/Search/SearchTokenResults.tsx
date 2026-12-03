'use client';

import { FilterChip, FilterChips } from '@dimensiondev/ui/FilterChips';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { SearchableRWATokenItem } from '#/components/Search/SearchableRWATokenItem.js';
import { SearchableTokenItem } from '#/components/Search/SearchableTokenItem.js';
import { SearchNoResultsDescription, SearchNoResultsMessage } from '#/components/Search/SearchNoResultsMessage.js';
import type { TokenSearchGroups } from '#/helpers/resolveTokenSearchGroups.js';

type SearchTokenCategory = keyof TokenSearchGroups;

interface SearchTokenResultsProps {
    groups: TokenSearchGroups;
    searchKeyword: string;
}

function getInitialCategory(groups: TokenSearchGroups): SearchTokenCategory {
    if (groups.rwa.length) return 'rwa';
    if (groups.coins.length) return 'coins';
    return 'dex';
}

export const SearchTokenResults = memo<SearchTokenResultsProps>(function SearchTokenResults({ groups, searchKeyword }) {
    const [category, setCategory] = useState<SearchTokenCategory>(() => getInitialCategory(groups));

    return (
        <>
            <FilterChips className="px-4 py-3">
                <FilterChip
                    selected={category === 'rwa'}
                    size="sm"
                    className="font-medium"
                    onClick={() => setCategory('rwa')}
                >
                    <Trans>Tokenized Stock</Trans>
                </FilterChip>
                <FilterChip
                    selected={category === 'coins'}
                    size="sm"
                    className="font-medium"
                    onClick={() => setCategory('coins')}
                >
                    <Trans>Coins</Trans>
                </FilterChip>
                <FilterChip
                    selected={category === 'dex'}
                    size="sm"
                    className="font-medium"
                    onClick={() => setCategory('dex')}
                >
                    <Trans>Dex</Trans>
                </FilterChip>
            </FilterChips>
            {category === 'rwa' ? (
                groups.rwa.length ? (
                    groups.rwa.map((token) => (
                        <SearchableRWATokenItem
                            key={`${token.chain_id}-${token.token_contract_address}`}
                            token={token}
                        />
                    ))
                ) : (
                    <NoResultsFallback
                        message={<SearchNoResultsMessage keyword={searchKeyword} />}
                        description={<SearchNoResultsDescription keyword={searchKeyword} />}
                    />
                )
            ) : null}
            {category === 'coins' ? (
                groups.coins.length ? (
                    groups.coins.map((token) => (
                        <SearchableTokenItem
                            key={`${token.id}-${token.address}`}
                            className="border-b border-line !p-4"
                            showMarketCap
                            showRank={false}
                            showSymbolInTitle={false}
                            token={token}
                        />
                    ))
                ) : (
                    <NoResultsFallback
                        message={<SearchNoResultsMessage keyword={searchKeyword} />}
                        description={<SearchNoResultsDescription keyword={searchKeyword} />}
                    />
                )
            ) : null}
            {category === 'dex' ? (
                groups.dex.length ? (
                    groups.dex.map((token) => (
                        <SearchableTokenItem
                            key={`${token.id}-${token.address}`}
                            className="border-b border-line !p-4"
                            showMarketCap
                            showRank={false}
                            showSymbolInTitle={false}
                            token={token}
                        />
                    ))
                ) : (
                    <NoResultsFallback
                        message={<SearchNoResultsMessage keyword={searchKeyword} />}
                        description={<SearchNoResultsDescription keyword={searchKeyword} />}
                    />
                )
            ) : null}
        </>
    );
});
