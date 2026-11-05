import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import type { PerpsClient } from '@dimensiondev/perps-core';
import { type PerpsAddress, perpsQueryKeys, usePerpsClient } from '@dimensiondev/perps-react';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

type SpotMarketsData = Awaited<ReturnType<PerpsClient['info']['spotMetaAndAssetCtxs']>>;

/** Keeps the HTTP account snapshots, spot and every perp DEX, in sync with Hyperliquid's streams. */
export function usePerpsAccountValueStream(address: PerpsAddress | undefined) {
    const client = usePerpsClient();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!address) return;

        let disposed = false;
        const subscriptions: Array<{ unsubscribe(): Promise<void> }> = [];
        const track = (op: string, request: Promise<{ unsubscribe(): Promise<void> }>) => {
            request
                .then((value) => {
                    if (disposed) void value.unsubscribe();
                    else subscriptions.push(value);
                })
                .catch((error) => {
                    // Stale/empty account value in a leveraged UI is dangerous; capture setup failures.
                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                        handler: 'usePerpsAccountValueStream',
                        op,
                        address: address ?? 'unknown',
                    });
                });
        };
        track(
            'webData2',
            client.subscriptions.webData2({ user: address }, (event) => {
                if (disposed) return;

                queryClient.setQueryData(perpsQueryKeys.account(address), event.clearinghouseState);
                if (event.spotState) {
                    queryClient.setQueryData(perpsQueryKeys.spotAccount(address), event.spotState);
                }
                queryClient.setQueryData<SpotMarketsData>(perpsQueryKeys.spotMarkets(), (current) =>
                    current ? [current[0], event.spotAssetCtxs] : current,
                );
            }),
        );
        // Positions on the other DEXes share the unified collateral, so their margin has to stay live too.
        track(
            'allDexsClearinghouseState',
            client.subscriptions.allDexsClearinghouseState({ user: address }, ({ clearinghouseStates }) => {
                if (disposed) return;

                for (const [dex, clearinghouseState] of clearinghouseStates) {
                    queryClient.setQueryData(perpsQueryKeys.account(address, dex), clearinghouseState);
                }
            }),
        );

        return () => {
            disposed = true;

            for (const subscription of subscriptions) void subscription.unsubscribe();
        };
    }, [address, client, queryClient]);
}
