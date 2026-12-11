import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { memo, useMemo } from 'react';

import { TabEmptyState } from '#/components/FireflyWallet/TabEmptyState.js';
import { SmallAssetsToggle } from '#/components/FireflyWallet/tabs/SmallAssetsToggle.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { TokenItem } from '#/components/TokenItem.js';
import { formatTokenFromFireflyTokenAsset } from '#/helpers/formatTokenFromFireflyTokenAsset.js';
import { getTokenPagePath } from '#/helpers/getTokenPagePath.js';
import { useExpandableTokens } from '#/hooks/useExpandableTokens.js';
import { useMultiChainTokens } from '#/hooks/useMultiChainTokens.js';

/**
 * Owned-token list shared by the wallets-home Crypto tab and the Tokens
 * portfolio page. Clicking a row opens the host token page.
 */
export const TokensList = memo(function TokensList() {
    const { data: rawData, isLoading } = useMultiChainTokens();
    const data = useMemo(
        () => rawData?.tokenAssets?.map((token) => formatTokenFromFireflyTokenAsset(token)) ?? [],
        [rawData],
    );
    const { tokens, canExpand, showSmall, setShowSmall } = useExpandableTokens(data);

    return (
        <div className="relative w-full">
            {isLoading ? (
                <LoadingPanel />
            ) : !data.length ? (
                <TabEmptyState />
            ) : (
                <div className="w-full pt-4">
                    {tokens.map((token) => (
                        <TokenItem
                            token={token}
                            key={`${token.chainId}-${token.id}`}
                            variant="portfolio"
                            className="rounded-none px-4 duration-100 hover:bg-ui-v2-surface-base"
                            onClick={() => {
                                iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
                                    path: getTokenPagePath({
                                        symbol: token.symbol,
                                        chainId: token.chainId,
                                        address: token.id,
                                    }),
                                });
                            }}
                        />
                    ))}
                    {canExpand ? (
                        <SmallAssetsToggle
                            className={tokens.length ? undefined : 'mt-0'}
                            showSmall={showSmall}
                            onToggle={() => setShowSmall((prev) => !prev)}
                        />
                    ) : null}
                </div>
            )}
        </div>
    );
});
