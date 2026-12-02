'use client';

import { TokenPlatformType } from '@dimensiondev/enums';
import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { SELECTED_CHIP_CLASSES } from '@dimensiondev/ui/selectedChipClasses';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { Trans } from '@lingui/react/macro';
import { isNumber } from 'lodash-es';
import { type HTMLProps, memo, useState } from 'react';

import type { SearchTokenInfo } from '#/providers/types/Firefly.js';

interface Props extends Omit<HTMLProps<HTMLDivElement>, 'onSelect'> {
    tokenInfos: SearchTokenInfo[];
    platformType: TokenPlatformType;
    onClose: () => void;
    onSelect: (tokenInfo: SearchTokenInfo) => void;
}

export const TokenSwitcher = memo<Props>(function TokenSwitcher({
    platformType,
    tokenInfos,
    onClose,
    onSelect,
    ...rest
}) {
    const allTabs = [
        {
            label: <Trans>Coins</Trans>,
            platformType: TokenPlatformType.Cex,
        },
        {
            label: <Trans>Dex</Trans>,
            platformType: TokenPlatformType.Dex,
        },
    ];
    // Only show tabs that have tokens
    const tabs = allTabs.filter((tab) => tokenInfos.some((tokenInfo) => tokenInfo.platform_type === tab.platformType));
    const [platform = platformType, setPlatform] = useState<TokenPlatformType>(
        () => tabs.find((tab) => tab.platformType === platformType)?.platformType ?? tabs[0]?.platformType,
    );

    const filteredTokens = platform
        ? tokenInfos.filter((tokenInfo) => tokenInfo.platform_type === platform)
        : tokenInfos;

    return (
        <div
            {...rest}
            className={cn(
                'flex cursor-default flex-col gap-2 rounded-2xl border border-line bg-primaryBottom px-3 py-[7px]',
                rest.className,
            )}
            onClick={(e) => {
                e.stopPropagation();
            }}
        >
            <button
                type="button"
                className="grid w-full cursor-pointer grid-cols-[20px_auto_20px] grid-rows-1 rounded-md text-main outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                onClick={onClose}
            >
                <span className="col-start-2 block text-center text-sm font-bold leading-[18px] text-main">
                    <Trans>View similar symbols</Trans>
                </span>
                <ChevronUpIcon width={20} height={20} />
            </button>
            <div className="flex gap-2">
                {tabs.map((tab) => {
                    return (
                        <button
                            type="button"
                            key={tab.platformType}
                            className={cn(
                                'flex h-6 cursor-pointer list-none justify-center rounded-md px-1.5 text-xs leading-6 outline-none focus-visible:ring-2 focus-visible:ring-highlight lg:flex-initial lg:justify-start',
                                platform === tab.platformType
                                    ? SELECTED_CHIP_CLASSES
                                    : 'bg-thirdMain text-second hover:text-highlight',
                            )}
                            onClick={() => setPlatform(tab.platformType)}
                            aria-pressed={platform === tab.platformType}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>
            <div className="no-scrollbar flex max-h-[220px] flex-col gap-2 overflow-auto">
                {filteredTokens.map((tokenInfo) => {
                    const market_data = tokenInfo.market_data;
                    const isUp = market_data?.price_change_percentage_24h
                        ? market_data.price_change_percentage_24h > 0
                        : null;
                    return (
                        <div
                            key={tokenInfo.id || `${tokenInfo.chain_id}-${tokenInfo.contract_address}`}
                            className="flex cursor-pointer gap-2 p-2"
                            onClick={() => {
                                onSelect(tokenInfo);
                                onClose();
                            }}
                        >
                            <TokenIcon
                                className="shrink-0"
                                icon={tokenInfo.image.large}
                                chainId={tokenInfo.chain_id}
                                disableBadge={tokenInfo.platform_type === TokenPlatformType.Cex}
                                name={tokenInfo.name}
                                alt={tokenInfo.name}
                                size={32}
                            />
                            <div className="flex flex-col">
                                <div className="text-base font-bold leading-4 text-main">{tokenInfo.name}</div>
                                <div className="text-small font-bold uppercase leading-4 text-secondary">
                                    {tokenInfo.symbol}
                                </div>
                            </div>
                            <div className="ml-auto flex flex-col items-end">
                                <div className="text-base font-bold leading-4 text-main">
                                    ${renderShrankPrice(formatPrice(market_data?.token_price_usd) ?? '-')}
                                </div>
                                {isNumber(market_data?.price_change_percentage_24h) ? (
                                    <div className="flex items-center text-small font-bold uppercase leading-4 text-secondary">
                                        <ChevronUpIcon
                                            width={16}
                                            height={16}
                                            className={
                                                isUp ? 'shrink-0 text-success' : 'shrink-0 rotate-180 text-danger'
                                            }
                                        />
                                        <span className={isUp ? 'text-success' : 'text-danger'}>
                                            {market_data.price_change_percentage_24h.toFixed(2)}%
                                        </span>
                                    </div>
                                ) : (
                                    <div className="flex items-center text-small font-bold uppercase leading-4 text-secondary">
                                        <span>-</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
});
