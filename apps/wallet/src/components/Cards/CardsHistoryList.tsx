import { getCardsHistoryRowKey } from '@dimensiondev/renaiss/getCardsHistoryKind';
import type { RenaissActivity } from '@dimensiondev/renaiss/types';
import type { ErrorPageProps } from '@dimensiondev/types';
import { useLingui } from '@lingui/react';
import { Trans } from '@lingui/react/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { memo, Suspense, useCallback, useMemo } from 'react';

import { CardsHistoryRow } from '#/components/Cards/CardsHistoryRow.js';
import { CardsListState } from '#/components/Cards/CardsListState.js';
import {
    getCardsExplorerTxUrl,
    toCardsHistoryPackLookup,
    toCardsHistoryRow,
} from '#/components/Cards/toCardsHistoryRow.js';
import { ErrorBoundary } from '#/components/ErrorBoundary.js';
import { ListInPage } from '#/components/ListInPage.js';
import { getCardsHistoryQueryKey, useCardsHistory } from '#/hooks/cards/useCardsHistory.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { getRenaissCardPacksQueryOptions } from '#/queries/renaiss/getRenaissCardPacksQueryOptions.js';
import { getRenaissFundingQueryOptions } from '#/queries/renaiss/getRenaissFundingQueryOptions.js';

function HistorySkeleton() {
    return (
        <div className="flex w-full flex-col gap-4 px-4 pt-3">
            {[0, 1].map((index) => (
                <div key={index} className="h-[154px] w-full animate-pulse rounded-2xl bg-ui-v2-surface-elevated" />
            ))}
        </div>
    );
}

const HistoryRows = memo(function HistoryRows({ safe, chainId }: { safe: string; chainId: number | null }) {
    const { i18n } = useLingui();
    const queryResult = useCardsHistory();
    // Testnet BscScan is not in the wallet's explorer table; funding names the chain's explorer.
    const { data: funding } = useQuery(getRenaissFundingQueryOptions(safe));
    const explorerUrl = funding?.explorerUrl ?? null;
    const explorerChainId = funding?.chainId ?? chainId;
    // The feed names a Gacha row's pack only by its on-chain id; while the catalog loads the row shows no pack.
    const { data: packs } = useQuery(getRenaissCardPacksQueryOptions());
    const packLookup = useMemo(() => (packs ? toCardsHistoryPackLookup(packs) : undefined), [packs]);
    const locale = i18n.locale;
    // A Deposit / Withdraw with the user's own wallet reads "Tokens Account" instead of the address.
    const { evmAddress } = useEmbeddedWalletAddresses();

    const itemContent = useCallback(
        (_: number, activity: RenaissActivity) => {
            const row = toCardsHistoryRow(activity, packLookup, evmAddress);
            // Unknown types are filtered by the hook already; a row that still fails to map renders nothing.
            if (!row) return <div className="h-px" />;
            return (
                <div className="px-4 pb-4">
                    <CardsHistoryRow
                        row={row}
                        txUrl={getCardsExplorerTxUrl(row.txHash, explorerChainId, explorerUrl)}
                        locale={locale}
                    />
                </div>
            );
        },
        [evmAddress, explorerChainId, explorerUrl, locale, packLookup],
    );

    if (!queryResult.data.length) {
        return <CardsListState message={<Trans>No activity yet</Trans>} />;
    }

    return (
        <ListInPage<RenaissActivity>
            queryResult={queryResult}
            noResultsFallbackRequired={false}
            className="pt-3"
            VirtualListProps={{
                listKey: `cards-history:${safe}`,
                computeItemKey: (_, activity) => getCardsHistoryRowKey(activity),
                itemContent,
                context: {
                    footerText: <Trans>No more activity</Trans>,
                },
            }}
        />
    );
});

function HistoryError({ reset }: ErrorPageProps) {
    const queryClient = useQueryClient();
    const { accountAddress } = useRenaissAccount();

    return (
        <CardsListState
            action="retry"
            message={<Trans>Failed to load the history</Trans>}
            onRetry={() => {
                void queryClient.resetQueries({ queryKey: getCardsHistoryQueryKey(accountAddress) }).then(reset);
            }}
        />
    );
}

/**
 * The Cards History tab (Figma 1236:35701): Pull, Gacha and Buy Back rows of the user's hosted EOA, plus
 * its Deposit and Withdraw rows (no Figma yet), newest first, loading the next page as the list scrolls. The suspense query only mounts once the
 * account has settled.
 */
export const CardsHistoryList = memo(function CardsHistoryList() {
    const account = useRenaissAccount();

    if (account.isLoading) return <HistorySkeleton />;
    if (account.isError) {
        return (
            <CardsListState
                action="retry"
                message={<Trans>Failed to load the history</Trans>}
                onRetry={() => void account.refetch()}
            />
        );
    }
    if (!account.isReady || !account.accountAddress) {
        return <CardsListState message={<Trans>No activity yet</Trans>} />;
    }

    return (
        <ErrorBoundary fallback={HistoryError}>
            <Suspense fallback={<HistorySkeleton />}>
                <HistoryRows safe={account.accountAddress} chainId={account.account?.chainId ?? null} />
            </Suspense>
        </ErrorBoundary>
    );
});
