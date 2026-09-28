import AddIcon from '@dimensiondev/assets/add-small.svg';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type ReactNode, useMemo, useState } from 'react';
import urlcat from 'urlcat';

import { AddCustomERC20Modal } from '#/components/AddCustomERC20Modal.js';
import { Button } from '#/components/Button.js';
import { TabEmptyState } from '#/components/FireflyWallet/TabEmptyState.js';
import { SmallAssetsToggle } from '#/components/FireflyWallet/tabs/SmallAssetsToggle.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { TokenItem } from '#/components/TokenItem.js';
import { formatTokenFromFireflyTokenAsset } from '#/helpers/formatTokenFromFireflyTokenAsset.js';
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
            <div className="-mt-12 ml-auto flex h-12 w-9 -translate-x-4 flex-row items-center justify-end">
                <AddButton />
            </div>
            {isLoading ? (
                <LoadingPanel />
            ) : !tokens.length ? (
                <TabEmptyState />
            ) : (
                <div className="w-full pt-4">
                    {tokens.map((token) => (
                        <TokenItem
                            token={token}
                            key={`${token.chainId}-${token.id}`}
                            variant="portfolio"
                            className="rounded-none px-4 duration-100 hover:bg-primaryBottom"
                            onClick={() => {
                                iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
                                    path: urlcat(`/token/${token.symbol}`, {
                                        chainId: token.chainId,
                                    }),
                                });
                            }}
                        />
                    ))}
                    {canExpand ? (
                        <SmallAssetsToggle showSmall={showSmall} onToggle={() => setShowSmall((prev) => !prev)} />
                    ) : null}
                </div>
            )}
        </div>
    );
});

function AddButton({ icon, className }: { icon?: ReactNode; className?: string }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <AddCustomERC20Modal open={open} onClose={() => setOpen(false)} />
            <Button
                variant="ghost"
                size="icon"
                className={classNames('[&_svg]:size-5', className)}
                onClick={() => setOpen(true)}
            >
                {icon ? icon : <AddIcon width={20} height={20} />}
            </Button>
        </>
    );
}
