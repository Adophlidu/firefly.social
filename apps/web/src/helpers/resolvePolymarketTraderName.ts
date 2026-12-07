import type { PolymarketRankItem } from '#/providers/firefly/prediction/getPolymarketRank.js';

// Polymarket names unnamed accounts after their address, with an optional timestamp: `0x2c33…0563-1759935795465`.
const GENERATED_NAME_PATTERN = /^0x[\da-f]{40}(-\d+)?$/i;

/** The name a trader chose, or undefined when there is only an address to show. */
export function resolvePolymarketTraderName({
    displayInfo,
    polymarketUserName,
}: Pick<PolymarketRankItem, 'displayInfo' | 'polymarketUserName'>): string | undefined {
    return [displayInfo?.fireflyName, polymarketUserName, displayInfo?.ensHandle].find(
        (name): name is string => !!name && !GENERATED_NAME_PATTERN.test(name),
    );
}
