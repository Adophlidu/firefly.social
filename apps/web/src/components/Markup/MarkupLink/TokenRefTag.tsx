'use client';

import { resolveTokenPageUrl } from '@dimensiondev/web3/resolvers/resolveTokenPageUrl';
import { memo, useMemo } from 'react';

import { Link } from '#/components/Link.js';
import { TokenTagHover } from '#/components/Markup/MarkupLink/TokenTagHover.js';
import { TWITTER_TOKEN_REF_CHAIN_IDS } from '#/helpers/twitterTokenRefChains.js';
import { useTokenInfo } from '#/hooks/useTokenInfo.js';

interface TokenRefTagProps {
    chain: string;
    /** The contract address, or `native` for a chain's own coin. */
    value: string;
    raw: string;
}

/** A Twitter `chain:address` / `coin:native` smart tag — resolves to `$SYMBOL`, linked to the token page. */
export const TokenRefTag = memo<TokenRefTagProps>(function TokenRefTag({ chain, value, raw }) {
    // A `<coin>:native` tag references the chain's own coin; its slug is the coin's CoinGecko id.
    const native = value === 'native';
    const chainId = TWITTER_TOKEN_REF_CHAIN_IDS[chain];
    const { data: token } = useTokenInfo(
        native ? { coingecko_id: chain } : { address: value, chain_id: chainId },
        native || chainId !== undefined,
    );
    const symbol = token?.symbol;

    const tokenPageUrl = useMemo(
        () =>
            native
                ? resolveTokenPageUrl({ identity: token?.id ?? chain, isCoinId: true })
                : resolveTokenPageUrl({ identity: value, chainId, address: value }),
        [native, token?.id, chain, value, chainId],
    );

    // Unresolved token — keep the raw text, no link (lossless, like AddressTag).
    if ((!native && !chainId) || !symbol) return <>{raw}</>;

    return (
        <TokenTagHover symbol={symbol}>
            <Link
                className="cursor-pointer text-highlight hover:underline"
                onClick={(e) => {
                    e.stopPropagation();
                }}
                prefetch={false}
                href={tokenPageUrl}
            >
                {`$${symbol}`}
            </Link>
        </TokenTagHover>
    );
});
