import type { PerpsModifyOrderIntent, PerpsOrderNotificationResult } from '@dimensiondev/iframe-bridge';
import { createPerpsClient, type PerpsWalletClient, resolveCoinStatic } from '@dimensiondev/perps-core';
import type { Address } from 'viem';

import { buildPerpsModifyOrder } from '#/components/Perps/buildPerpsModifyOrder.js';
import { getPerpsOrderNotificationResults } from '#/components/Perps/getPerpsOrderNotificationResults.js';
import { toRawPerpsCoin } from '#/components/Perps/perpsCoin.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';

interface ExecutePerpsModifyOrderOptions {
    intent: PerpsModifyOrderIntent;
    address: Address;
    walletClient: PerpsWalletClient;
}

export async function executePerpsModifyOrder({
    intent,
    address,
    walletClient,
}: ExecutePerpsModifyOrderOptions): Promise<PerpsOrderNotificationResult[]> {
    const client = createPerpsClient();
    try {
        const markets = await client.info.allPerpMetas();
        const coin = toRawPerpsCoin(intent.coin);
        const coinInfo = resolveCoinStatic(markets, coin);
        if (!coinInfo) throw new Error('Market metadata is unavailable.');

        const orders = await client.info.frontendOpenOrders({ user: address, dex: coinInfo.dex });
        const order = orders.find((candidate) => candidate.coin === coin && String(candidate.oid) === intent.orderId);
        if (!order) throw new Error('The order is no longer available.');

        return await withSkipPinCodeCheck(async () => {
            const exchange = client.createExchangeClient(walletClient);
            const response = await exchange.batchModify({
                modifies: [
                    buildPerpsModifyOrder({
                        order,
                        asset: coinInfo.hlCoinIndex,
                        szDecimals: coinInfo.meta.szDecimals,
                        field: intent.field,
                        value: intent.value,
                    }),
                ],
            });
            return getPerpsOrderNotificationResults(response, false, [
                { coin, side: order.side, total: intent.field === 'size' ? intent.value : order.sz },
            ]);
        });
    } finally {
        await client.close();
    }
}
