import { SearchType } from '@dimensiondev/enums';
import { trimify } from '@dimensiondev/utils/trimify';
import { isValidAddress, isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';

export function resolveSearchTypeFromQuery(query: string, isTokenAddress?: boolean, currentSearchType?: SearchType) {
    const trimmed = trimify(query || '');

    if (trimmed.startsWith('@')) return SearchType.Profiles;
    if (trimmed.startsWith('/')) return SearchType.Clubs;
    if (currentSearchType === SearchType.Tokens && isValidAddress(trimmed)) return SearchType.Tokens;
    if (trimmed.startsWith('$') || (isValidAddressEthereum(trimmed) && isTokenAddress)) return SearchType.Tokens;

    return SearchType.Posts;
}
