import NoDataIllustration from '@dimensiondev/assets/wallet-empty.svg';
import { NetworkType } from '@dimensiondev/enums';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { Badge } from '@dimensiondev/ui/Badge';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useMemo, useState } from 'react';

import { ChainIcon } from '#/components/ChainIcon.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import {
    filterWithdrawTokenGroups,
    formatMinCheckoutUsd,
    type NormalizedWithdrawTokenGroup,
} from '#/helpers/polymarketWithdrawTokens.js';
import { getPolymarketWithdrawSupportedTokenGroupsQueryOptions } from '#/queries/firefly/getPolymarketWithdrawSupportedTokensQueryOptions.js';

interface WithdrawTokenPickerProps {
    onSelect: (token: { address: string; chainId: number }) => void;
    onBack: () => void;
}

const EMPTY_GROUPS: NormalizedWithdrawTokenGroup[] = [];
const NAV_BAR_CLASS_NAME =
    'h-12 text-[18px] leading-[26px] text-ui-v2-text-primary [&_button]:hover:bg-ui-v2-surface-elevated [&_button]:focus-visible:ring-ui-v2-text-primary';

function MinAmountLabel({ minCheckoutUsd }: { minCheckoutUsd: number }) {
    const minLabel = formatMinCheckoutUsd(minCheckoutUsd);
    if (!minLabel) return null;
    return (
        <span className="shrink-0 font-mono text-small font-medium leading-4 text-ui-v2-text-tertiary">
            <Trans>Min: {minLabel}</Trans>
        </span>
    );
}

/**
 * Grouped withdrawal token picker aligned with mobile (`PolymarketWithdrawTokenSelectScene`):
 * a single local search field over the backend's ordered v2 withdraw whitelist groups, with
 * single-network tokens selecting directly (showing their chain badge and minimum USD) and
 * multi-network tokens drilling into an inline Select Network step.
 */
export const WithdrawTokenPicker = memo(function WithdrawTokenPicker({ onSelect, onBack }: WithdrawTokenPickerProps) {
    const [keyword, setKeyword] = useState('');
    const [selectedGroup, setSelectedGroup] = useState<NormalizedWithdrawTokenGroup | null>(null);
    const {
        data: groups = EMPTY_GROUPS,
        isLoading,
        isError,
        refetch,
    } = useQuery(getPolymarketWithdrawSupportedTokenGroupsQueryOptions());

    const filteredGroups = useMemo(() => filterWithdrawTokenGroups(groups, keyword), [groups, keyword]);

    if (selectedGroup) {
        return (
            <main className="ui-v2 flex h-screen w-full flex-col overflow-hidden bg-ui-v2-surface-background">
                <div className="shrink-0 bg-ui-v2-surface-background">
                    <NavigationBar onBack={() => setSelectedGroup(null)} className={NAV_BAR_CLASS_NAME}>
                        <Trans>Select Network</Trans>
                    </NavigationBar>
                </div>
                <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-2">
                    {selectedGroup.networks.map((network) => (
                        <button
                            key={`${network.chain_id}-${network.token_address}`}
                            type="button"
                            className="flex w-full cursor-pointer items-center gap-2.5 py-3 text-left"
                            onClick={() => onSelect({ address: network.token_address, chainId: network.chain_id })}
                        >
                            <ChainIcon chainId={network.chain_id} size={40} />
                            <span className="min-w-0 flex-1 truncate text-medium font-semibold leading-[22px] text-ui-v2-text-primary">
                                {network.chain_name}
                            </span>
                            <MinAmountLabel minCheckoutUsd={network.min_checkout_usd} />
                        </button>
                    ))}
                </div>
            </main>
        );
    }

    return (
        <main className="ui-v2 flex h-screen w-full flex-col overflow-hidden bg-ui-v2-surface-background">
            <div className="shrink-0 bg-ui-v2-surface-background">
                <NavigationBar onBack={onBack} className={NAV_BAR_CLASS_NAME}>
                    <Trans>Select Token</Trans>
                </NavigationBar>
                <div className="px-4 py-2">
                    <div className="flex h-11 items-center gap-2 rounded-full bg-ui-v2-surface-base px-2.5">
                        <SearchIcon
                            width={20}
                            height={20}
                            className="size-5 shrink-0 text-ui-v2-text-primary"
                            aria-hidden
                        />
                        <input
                            type="search"
                            value={keyword}
                            placeholder={t`Search token or contract`}
                            className="h-full min-w-0 flex-1 border-0 bg-transparent text-medium font-medium text-ui-v2-text-primary outline-none placeholder:text-ui-v2-text-disabled focus:ring-0"
                            onChange={(event) => setKeyword(event.target.value)}
                        />
                    </div>
                </div>
            </div>
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4">
                {isLoading ? (
                    <LoadingPanel />
                ) : isError ? (
                    <LoadErrorFallback
                        role="alert"
                        size="md"
                        message={<Trans>Failed to load</Trans>}
                        description={<Trans>Check your connection and try again.</Trans>}
                        onRetry={() => void refetch()}
                    />
                ) : filteredGroups.length ? (
                    filteredGroups.map((group) => {
                        const isMultichain = group.networks.length > 1;
                        const singleNetwork = isMultichain ? undefined : group.networks[0];
                        return (
                            <button
                                key={group.key}
                                type="button"
                                className="flex w-full cursor-pointer items-center gap-2.5 py-3 text-left"
                                onClick={() => {
                                    if (singleNetwork) {
                                        onSelect({
                                            address: singleNetwork.token_address,
                                            chainId: singleNetwork.chain_id,
                                        });
                                        return;
                                    }
                                    setSelectedGroup(group);
                                }}
                            >
                                <TokenIcon
                                    size={40}
                                    badgeSize={16}
                                    className="shrink-0"
                                    badgeClassName="ui-v2-token-badge"
                                    icon={group.tokenIcon}
                                    symbol={group.tokenSymbol}
                                    name={group.tokenName}
                                    networkType={
                                        singleNetwork
                                            ? isSolanaChain(singleNetwork.chain_id)
                                                ? NetworkType.Solana
                                                : NetworkType.Ethereum
                                            : undefined
                                    }
                                    chainId={singleNetwork?.chain_id}
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="flex items-center gap-1">
                                        <span className="truncate text-medium font-semibold leading-[22px] text-ui-v2-text-primary">
                                            {group.tokenSymbol}
                                        </span>
                                        {isMultichain ? (
                                            <Badge>
                                                <Trans>Multichain</Trans>
                                            </Badge>
                                        ) : null}
                                    </span>
                                    <span className="block truncate text-small font-medium leading-4 text-ui-v2-text-tertiary">
                                        {group.tokenName}
                                    </span>
                                </span>
                                {singleNetwork ? (
                                    <MinAmountLabel minCheckoutUsd={singleNetwork.min_checkout_usd} />
                                ) : null}
                            </button>
                        );
                    })
                ) : (
                    <NoResultsFallback
                        size="md"
                        illustration={NoDataIllustration}
                        message={keyword.trim() ? <Trans>No tokens found</Trans> : <Trans>No tokens</Trans>}
                    />
                )}
            </div>
        </main>
    );
});
