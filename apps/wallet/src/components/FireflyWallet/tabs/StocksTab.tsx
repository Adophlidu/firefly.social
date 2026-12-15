import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { memo, useCallback, useMemo } from 'react';

import { TabEmptyState } from '#/components/FireflyWallet/TabEmptyState.js';
import { SmallAssetsToggle } from '#/components/FireflyWallet/tabs/SmallAssetsToggle.js';
import { useStockTokens } from '#/components/FireflyWallet/tabs/useStockTokens.js';
import { formatStockTokenBalance } from '#/components/SwapUI/TokenSelector/stockTokenPresentation.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import { formatHoldingUSD } from '#/helpers/formatHoldingUSD.js';
import { getTokenPagePath } from '#/helpers/getTokenPagePath.js';
import { useExpandableTokens } from '#/hooks/useExpandableTokens.js';
import type { SwapToken } from '#/providers/swap/types.js';

const StockRow = memo(function StockRow({ token }: { token: SwapToken }) {
    const handleClick = useCallback(() => {
        iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
            path: getTokenPagePath(token),
        });
    }, [token]);

    return (
        <button
            type="button"
            className="flex h-16 w-full items-center gap-2.5 px-4 text-left duration-100 hover:bg-ui-v2-surface-base"
            onClick={handleClick}
        >
            <TokenIcon
                networkType={token.networkType}
                chainId={token.chainId}
                icon={token.logoURI}
                name={token.name}
                symbol={token.symbol}
                size={40}
                badgeSize={14}
                className="shrink-0"
            />
            <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-base font-semibold leading-6 text-main">{token.name}</span>
                <span className="truncate text-small leading-4 text-second">
                    {formatStockTokenBalance(token.balance)} {token.symbol}
                </span>
            </span>
            <span className="shrink-0 text-base font-semibold leading-6 text-main">
                {formatHoldingUSD(token.usdValue, token.balance)}
            </span>
        </button>
    );
});

/** Stocks tab of the wallets home and the Tokens portfolio page. */
export const StocksTab = memo(function StocksTab() {
    const { data: rawStocks = [], isLoading } = useStockTokens();
    // Same < 1 USD collapse as the Crypto tab: default to the high-value rows.
    const stocks = useMemo(() => rawStocks.map((token) => ({ ...token, usdValue: token.usdValue ?? 0 })), [rawStocks]);
    const { tokens, canExpand, showSmall, setShowSmall } = useExpandableTokens(stocks);

    if (isLoading) {
        return (
            <div className="w-full px-4 py-3">
                <Skeleton className="h-16 rounded-xl" />
            </div>
        );
    }
    if (!stocks.length) return <TabEmptyState />;
    return (
        <div className="w-full">
            {tokens.map((token) => (
                <StockRow token={token} key={`${token.chainId}-${token.address}`} />
            ))}
            {canExpand ? (
                <SmallAssetsToggle
                    className={tokens.length ? undefined : 'mt-0'}
                    showSmall={showSmall}
                    onToggle={() => setShowSmall((prev) => !prev)}
                />
            ) : null}
        </div>
    );
});
