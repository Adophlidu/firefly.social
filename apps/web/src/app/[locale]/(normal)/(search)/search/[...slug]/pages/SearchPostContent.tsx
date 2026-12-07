'use client';

import { SearchPostList } from '#/components/Search/SearchPostList.js';
import type { SearchResultState } from '#/store/useSearchStore.js';

type Props = Pick<SearchResultState, 'searchKeyword' | 'searchType' | 'source'>;

export function SearchPostContent({ searchKeyword, searchType, source }: Props) {
    return <SearchPostList keyword={searchKeyword} source={source} searchType={searchType} />;
}
