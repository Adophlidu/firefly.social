import type { SwapAccessPath } from '@dimensiondev/enums';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useSetAtom } from 'jotai';
import { useEffect, useState } from 'react';

import { SwapNavigationBar } from '#/components/SwapUI/SwapNavigationBar.js';
import { SwapPanel } from '#/components/SwapUI/SwapPanel.js';
import { invalidateSwapBalances } from '#/helpers/swap/invalidateSwapBalances.js';
import { resolveSwapUrlPair, type SwapPairSearch } from '#/helpers/swap/resolveSwapUrlPair.js';
import {
    accessPathAtom,
    copyTradeContextAtom,
    externalEvmAddressAtom,
    externalEvmIconAtom,
    externalEvmNameAtom,
    externalSolanaAddressAtom,
    hydrateSwapPairAtom,
} from '#/store/swap/swapState.js';

interface SwapSearch extends SwapPairSearch {
    entry?: SwapAccessPath;
    externalEvm?: string;
    externalEvmIcon?: string;
    externalEvmName?: string;
    externalSolana?: string;
    copyHash?: string;
    copyOwner?: string;
}

export function SwapPage() {
    const search = useSearch({ from: '/swap/' }) as SwapSearch;
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [isInitialized, setIsInitialized] = useState(false);

    const hydrateSwapPair = useSetAtom(hydrateSwapPairAtom);
    const setAccessPath = useSetAtom(accessPathAtom);
    const setCopyTradeContext = useSetAtom(copyTradeContextAtom);
    const setExternalEvmAddress = useSetAtom(externalEvmAddressAtom);
    const setExternalEvmIcon = useSetAtom(externalEvmIconAtom);
    const setExternalEvmName = useSetAtom(externalEvmNameAtom);
    const setExternalSolanaAddress = useSetAtom(externalSolanaAddressAtom);

    // Sync URL params into atoms, then clear URL — allows new navigation to override
    useEffect(() => {
        const hasParams =
            search.chain ||
            search.from ||
            search.to ||
            search.toChain ||
            search.entry ||
            search.externalEvm ||
            search.externalEvmIcon ||
            search.externalEvmName ||
            search.externalSolana ||
            search.copyHash ||
            search.copyOwner;

        if (hasParams) {
            // Deep-link entry: drop cached balances so the panel fetches fresh ones.
            invalidateSwapBalances(queryClient);
            const hasPairParams = !!(search.chain || search.toChain || search.from || search.to);
            const pair = resolveSwapUrlPair(search);
            if (pair) hydrateSwapPair(pair);

            if (search.entry) setAccessPath(search.entry);
            if (search.copyHash && search.copyOwner)
                setCopyTradeContext({ hash: search.copyHash, owner: search.copyOwner });
            if (search.externalEvm) {
                setExternalEvmAddress(search.externalEvm);
                setExternalEvmIcon(search.externalEvmIcon ?? null);
                setExternalEvmName(search.externalEvmName ?? null);
            }
            if (search.externalSolana) setExternalSolanaAddress(search.externalSolana);

            if (!hasPairParams || pair) {
                navigate({ to: '/swap', search: {}, replace: true });
            }
        }

        // Mark as initialized after atoms are set (or if there were no params)
        setIsInitialized(true);
    }, [
        search,
        navigate,
        queryClient,
        hydrateSwapPair,
        setAccessPath,
        setCopyTradeContext,
        setExternalEvmAddress,
        setExternalEvmIcon,
        setExternalEvmName,
        setExternalSolanaAddress,
    ]);

    // Don't render SwapPanel until atoms are initialized to prevent wrong wallet selection
    if (!isInitialized) {
        return (
            <div className="relative mx-auto flex min-h-0 w-full max-w-[800px] grow flex-col">
                <SwapNavigationBar />
                <div className="min-h-0 grow p-4" />
            </div>
        );
    }

    return (
        <div className="relative mx-auto flex min-h-0 w-full max-w-[800px] grow flex-col">
            <SwapNavigationBar />
            <SwapPanel className="min-h-0 grow p-4" />
        </div>
    );
}
