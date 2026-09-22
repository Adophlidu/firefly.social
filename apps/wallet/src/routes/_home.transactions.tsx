import { NetworkType } from '@dimensiondev/enums';
import { chains } from '@dimensiondev/web3/chains/eth';
import { solana } from '@dimensiondev/web3/chains/sol';
import { createFileRoute, useSearch } from '@tanstack/react-router';
import { lazy, Suspense, useState } from 'react';
import { z } from 'zod';

import { LoadingPanel } from '#/components/LoadingPanel.js';
import { TransactionDetailModal } from '#/components/TransactionDetailModal/TransactionDetailModal.js';
import { TransactionHistory } from '#/components/Transactions.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { TransactionHistoryItem } from '#/providers/types/Firefly.js';

const FireflyWalletChainSelectorWithNetworkType = lazy(() =>
    import('#/components/FireflyWallet/FireflyWalletChainSelectorWithNetworkType.js').then((module) => ({
        default: module.FireflyWalletChainSelectorWithNetworkType,
    })),
);

const transactionsSearchSchema = z.object({
    network: z.nativeEnum(NetworkType).optional(),
});

export const Route = createFileRoute('/_home/transactions')({
    component: TransactionsPage,
    pendingComponent: LoadingPanel,
    validateSearch: transactionsSearchSchema,
});

function TransactionsPage() {
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();
    const { network } = useSearch({ from: '/_home/transactions' });
    const [networkType, setNetworkType] = useState<NetworkType>(network ?? NetworkType.Ethereum);
    const [selectedTransaction, setSelectedTransaction] = useState<TransactionHistoryItem | null>(null);

    const isEvm = networkType === NetworkType.Ethereum;
    const address = isEvm ? evmAddress : solanaAddress;
    const chainIds = isEvm ? chains.map((x) => x.id) : [solana.id as number];

    return (
        <div className="w-full px-4">
            <div className="relative z-10 ml-auto mt-[-52px] flex h-11 w-0 items-center justify-end">
                <FireflyWalletChainSelectorWithNetworkType
                    selectedChain={networkType}
                    onSelectChain={setNetworkType}
                    noLabel
                />
            </div>
            {address ? (
                <Suspense fallback={<LoadingPanel />}>
                    <TransactionHistory
                        chains={chainIds}
                        address={address}
                        onSelectTransaction={setSelectedTransaction}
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
