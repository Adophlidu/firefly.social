import { NetworkType } from '@dimensiondev/enums';
import { chains } from '@dimensiondev/web3/chains/eth';
import { solana } from '@dimensiondev/web3/chains/sol';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { useAtomValue } from 'jotai';
import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { z } from 'zod/v3';

import { ActivitySettingsPanel } from '#/components/FireflyWallet/ActivitySettingsPanel.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { TransactionDetailModal } from '#/components/TransactionDetailModal/TransactionDetailModal.js';
import { TransactionHistory } from '#/components/Transactions.js';
import { filterTransactionHistory } from '#/helpers/activityFilters.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { TransactionHistoryItem } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { activitySettingsAtom } from '#/store/activitySettings.js';

const FireflyWalletChainSelectorWithNetworkType = lazy(() =>
    import('#/components/FireflyWallet/FireflyWalletChainSelectorWithNetworkType.js').then((module) => ({
        default: module.FireflyWalletChainSelectorWithNetworkType,
    })),
);

const activitiesSearchSchema = z.object({
    network: z.nativeEnum(NetworkType).optional(),
});

export const Route = createFileRoute('/tokens/activities')({
    component: ActivitiesPage,
    pendingComponent: LoadingPanel,
    validateSearch: activitiesSearchSchema,
});

function ActivitiesPage() {
    const navigate = useNavigate();
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();
    const { data: polymarketAccount } = useQuery(getPolymarketAccountQueryOptions());
    const { network } = useSearch({ from: '/tokens/activities' });
    const [selectedTransaction, setSelectedTransaction] = useState<TransactionHistoryItem | null>(null);
    const settings = useAtomValue(activitySettingsAtom);

    // The search param is the single source of truth so the filter survives reloads.
    const networkType = network ?? NetworkType.Ethereum;
    const setNetworkType = useCallback(
        (value: NetworkType) => {
            navigate({ to: '/tokens/activities', search: (prev) => ({ ...prev, network: value }), replace: true });
        },
        [navigate],
    );

    const isEvm = networkType === NetworkType.Ethereum;
    const address = isEvm ? evmAddress : solanaAddress;
    const chainIds = isEvm ? chains.map((x) => x.id) : [solana.id as number];

    // Withdrawals the user initiated arrive as receive-only rows (Relay
    // deliveries, or sends from their own accounts incl. the Polymarket
    // proxy); exempt them from the unusual-activity filter.
    const ownAddresses = useMemo(() => {
        const addresses = new Set<string>();
        for (const own of [evmAddress, solanaAddress, polymarketAccount?.proxyAddress]) {
            if (own) addresses.add(own.toLowerCase());
        }

        return addresses;
    }, [evmAddress, solanaAddress, polymarketAccount?.proxyAddress]);

    const filter = useCallback(
        (items: TransactionHistoryItem[]) => filterTransactionHistory(items, settings, ownAddresses),
        [settings, ownAddresses],
    );

    return (
        <div className="ui-v2 w-full">
            <div className="flex items-center justify-between px-4 pt-3">
                <FireflyWalletChainSelectorWithNetworkType selectedChain={networkType} onSelectChain={setNetworkType} />
                <ActivitySettingsPanel />
            </div>
            {address ? (
                <Suspense fallback={<LoadingPanel />}>
                    <TransactionHistory
                        chains={chainIds}
                        address={address}
                        onSelectTransaction={setSelectedTransaction}
                        filter={filter}
                    />
                </Suspense>
            ) : (
                <LoadingPanel />
            )}
            <TransactionDetailModal
                open={!!selectedTransaction}
                transaction={selectedTransaction ?? undefined}
                onClose={() => setSelectedTransaction(null)}
            />
        </div>
    );
}
