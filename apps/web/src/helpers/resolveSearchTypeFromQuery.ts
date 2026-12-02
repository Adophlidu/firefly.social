import { SearchType } from '@dimensiondev/enums';
import { trimify } from '@dimensiondev/utils/trimify';
import { isValidAddress, isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';

/**
 * An explicit prefix (`@`, `/`, `$`) or a token address picks the search type; anything else stays
 * in `currentSearchType` (e.g. the Explore tab the user is on) and falls back to posts.
 */
export function resolveSearchTypeFromQuery(query: string, isTokenAddress?: boolean, currentSearchType?: SearchType) {
    const trimmed = trimify(query || '');

    if (trimmed.startsWith('@')) return SearchType.Profiles;
    if (trimmed.startsWith('/')) return SearchType.Clubs;
    if (currentSearchType === SearchType.Tokens && isValidAddress(trimmed)) return SearchType.Tokens;
    if (trimmed.startsWith('$') || (isValidAddressEthereum(trimmed) && isTokenAddress)) return SearchType.Tokens;

    return currentSearchType ?? SearchType.Posts;
}
