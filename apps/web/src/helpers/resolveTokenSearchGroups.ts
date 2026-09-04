import { TokenPlatformType } from '@dimensiondev/enums';
import { normalizeSolChainId } from '@dimensiondev/web3/chains';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils';
import type { TokenWithMarket } from '@dimensiondev/workers-token';

import type { RWAToken } from '#/providers/types/Firefly.js';

export interface TokenSearchGroups {
    rwa: RWAToken[];
    coins: TokenWithMarket[];
    dex: TokenWithMarket[];
}

export function normalizeTokenSearchKeyword(keyword: string) {
    return keyword.trim().replace(/^\$+/, '').trim();
}

function createTokenIdentity(chainId: number, address: string) {
    const normalizedAddress = isValidAddressEthereum(address) ? address.toLowerCase() : address;
    return `${normalizeSolChainId(chainId)}:${normalizedAddress}`;
}

export function resolveTokenSearchGroups(tokens: TokenWithMarket[], rwaTokens: RWAToken[]): TokenSearchGroups {
    const rwaIdentities = new Set<string>();
    const uniqueRWATokens = rwaTokens.filter((token) => {
        const identity = createTokenIdentity(token.chain_id, token.token_contract_address);
        if (rwaIdentities.has(identity)) return false;
        rwaIdentities.add(identity);
        return true;
    });
    const groups: TokenSearchGroups = { rwa: uniqueRWATokens, coins: [], dex: [] };

    tokens.forEach((token) => {
        if (token.is_stock) return;
        if (
            token.chainId &&
            token.address &&
            rwaIdentities.has(createTokenIdentity(token.chainId, token.address))
        ) {
            return;
        }

        if (token.platform_type === TokenPlatformType.Dex || (token.address && !token.platform_type)) {
            groups.dex.push(token);
        } else {
            groups.coins.push(token);
        }
    });

    return groups;
}
