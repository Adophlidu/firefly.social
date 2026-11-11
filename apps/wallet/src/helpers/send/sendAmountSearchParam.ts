import { z } from 'zod/v3';

const POSITIVE_DECIMAL = /^\d+(\.\d+)?$/;

export function isValidSendAmount(amount: string) {
    return POSITIVE_DECIMAL.test(amount) && Number(amount) > 0;
}

/**
 * The `amount` search param of `/send/tokens` deep links: a positive decimal or nothing.
 * TanStack Router JSON-parses search values, so `amount=0.01` arrives as a number.
 */
export const sendAmountSearchParam = z
    .union([z.string(), z.number().finite()])
    .transform((value) => String(value))
    .refine(isValidSendAmount)
    .optional()
    .catch(undefined);
