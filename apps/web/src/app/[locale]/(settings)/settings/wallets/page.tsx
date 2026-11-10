'use client';

import EvmIcon from '@dimensiondev/assets/evm.svg';
import SolanaIcon from '@dimensiondev/assets/solana.svg';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { Source, WalletSource } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { delay } from '@dimensiondev/utils/delay';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useMemo } from 'react';

import { AddWalletButton } from '#/app/[locale]/(settings)/components/AddWalletButton.js';
import { ConnectionListGroup } from '#/app/[locale]/(settings)/components/ConnectionListGroup.js';
import { ConnectionListToolbar } from '#/app/[locale]/(settings)/components/ConnectionListToolbar.js';
import { useConnectionListFilters } from '#/app/[locale]/(settings)/components/hooks/useConnectionListFilters.js';
import { SettingsSection } from '#/app/[locale]/(settings)/components/Section.js';
import { WalletItem } from '#/app/[locale]/(settings)/components/WalletItem.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import type { FireflyWalletConnection } from '#/providers/types/Firefly.js';

const CHAINS = {
    eth: { icon: EvmIcon, title: <Trans>EVM wallets</Trans> },
    solana: { icon: SolanaIcon, title: <Trans>Solana wallets</Trans> },
};

function getWalletPriority(connection: FireflyWalletConnection) {
    return connection.isDefault ? 2 : connection.isConnected ? 1 : 0;
}

function matchesQuery(connection: FireflyWalletConnection, query: string) {
    return [connection.address, ...(connection.ens ?? [])].some((x) => x.toLowerCase().includes(query));
}

export default function Wallets() {
    const isLogin = useIsLoginFirefly();

    const {
        data: { connected = EMPTY_LIST, evmConnections = EMPTY_LIST, solanaConnections = EMPTY_LIST } = {},
        isLoading,
        isRefetching,
        refetch,
    } = useAllConnections();

    const groups = useMemo(() => {
        return (
            [
                { key: 'eth', items: evmConnections },
                { key: 'solana', items: solanaConnections },
            ] as const
        )
            .map(({ key, items }) => ({
                key,
                // Primary first, then connected, then wallets found through public registries.
                items: items
                    .filter((c) => c.source !== WalletSource.Particle)
                    .sort((a, b) => getWalletPriority(b) - getWalletPriority(a)),
            }))
            .filter(({ items }) => items.length);
    }, [evmConnections, solanaConnections]);

    const { query, setQuery, activeFilter, setFilter, totalCount, showFilters, searching, visibleGroups } =
        useConnectionListFilters(groups, matchesQuery);

    return (
        <SettingsSection title={<Trans>Connected wallets</Trans>}>
            {!isLogin ? (
                <NotLoginFallback source={Source.Posts} />
            ) : isLoading ? (
                <Loading className="!min-h-[200px]" />
            ) : (
                <div className="flex w-full flex-col gap-6">
                    <ConnectionListToolbar
                        showFilters={showFilters}
                        searchLabel={t`Search wallets`}
                        query={query}
                        onQueryChange={setQuery}
                        action={
                            <AddWalletButton
                                openWallets
                                connections={connected}
                                disabled={isRefetching}
                                onSuccess={async () => {
                                    await delay(1000);
                                    await refetch();
                                }}
                            />
                        }
                        filterLabel={t`Filter by chain`}
                        filterOptions={groups.map(({ key, items }) => {
                            const { icon: Icon, title } = CHAINS[key];
                            return {
                                key,
                                icon: <Icon width={16} height={16} className="size-4 shrink-0" />,
                                label: title,
                                count: items.length,
                            };
                        })}
                        activeFilter={activeFilter}
                        onFilterChange={setFilter}
                        totalCount={totalCount}
                    />

                    {!groups.length ? <NoResultsFallback message={<Trans>No available wallet.</Trans>} /> : null}

                    {visibleGroups.length ? (
                        visibleGroups.map(({ key, items, total }) => {
                            const { icon: Icon, title } = CHAINS[key];
                            return (
                                <ConnectionListGroup
                                    key={key}
                                    id={`connected-wallets-${key}`}
                                    icon={<Icon width={20} height={20} className="size-5 shrink-0" />}
                                    title={title}
                                    items={items}
                                    total={total}
                                    searching={searching}
                                    renderItem={(connection) => (
                                        <WalletItem key={connection.address} connection={connection} />
                                    )}
                                />
                            );
                        })
                    ) : searching ? (
                        <NoResultsFallback
                            size="sm"
                            role="status"
                            message={<Trans>No wallets match “{query}”</Trans>}
                        />
                    ) : null}
                </div>
            )}
        </SettingsSection>
    );
}
