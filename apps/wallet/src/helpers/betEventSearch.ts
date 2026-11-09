import { z } from 'zod/v3';

/**
 * A navigation with a path string parses `outcome=0` as a number, while the host sends strings.
 * The modal layer and a deposit's return both navigate that way.
 */
const searchValue = z.union([z.string(), z.number()]).transform(String).optional();

export const betEventSearchSchema = z
    .object({
        side: searchValue,
        type: searchValue,
        outcome: searchValue,
        expiration: searchValue,
        eventSlug: searchValue,
        conditionId: searchValue,
        limitPrice: searchValue,
    })
    .passthrough();

/** What the order form held when it left for a deposit; it travels in the event URL. */
export type BetOrderDraft = { amount: string } | { shares: string; limitPrice: string };

/** Search params that bring the form back as the user left it after a deposit. */
export function toBetDepositSearch(
    search: Record<string, unknown>,
    current: { side: string; orderType: string; outcome: number; expiration: string },
    draft: BetOrderDraft,
) {
    const kept = Object.entries(search).filter(
        ([key, value]) => key !== 'modal' && value !== undefined && value !== null,
    );
    return {
        ...Object.fromEntries(kept.map(([key, value]) => [key, String(value)])),
        side: current.side,
        type: current.orderType.toLowerCase(),
        outcome: String(current.outcome),
        expiration: current.expiration.toLowerCase(),
        // Keeps polling the balance while the deposit lands.
        funding: '1',
        ...draft,
    };
}
