import { z } from 'zod';

/**
 * Accounts a Transfer can be anchored on: the page keeps the anchor on one side whatever the user
 * picks (opened from the Cards page, it only means "fund Cards" or "withdraw from Cards").
 */
export const TRANSFER_ANCHORS = ['cards'] as const;
export type TransferAnchor = (typeof TRANSFER_ANCHORS)[number];

/** Search params of `/transfer`. */
export const transferSearchSchema = z.object({
    // `cards` is dropped by `isEnabledTransferAccount` while the Cards flag is off.
    from: z.enum(['tokens', 'predictions', 'perps', 'cards']).optional(),
    to: z.enum(['tokens', 'predictions', 'perps', 'cards']).optional(),
    // Dropped by `isEnabledTransferAccount` like `from`/`to` (Cards flag off).
    anchor: z.enum(TRANSFER_ANCHORS).optional(),
    // Set on return from /swap/select-token.
    address: z.string().optional(),
    chainId: z.coerce.number().optional(),
});
