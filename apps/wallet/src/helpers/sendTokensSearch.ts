import { isValidAddress } from '@dimensiondev/web3/utils/isValidAddress';
import { z } from 'zod';

const POSITIVE_DECIMAL = /^\d+(\.\d+)?$/;

export function isValidSendAmount(amount: string) {
    return POSITIVE_DECIMAL.test(amount) && Number(amount) > 0;
}

/**
 * `/send/tokens` deep links may pre-fill the recipient and amount. Anything that is not a
 * wallet address or a positive decimal is dropped instead of being written into the form.
 * TanStack Router JSON-parses search values, so `amount=0.01` arrives as a number.
 */
export const sendTokensSearchSchema = z.object({
    chain: z.coerce.number().optional(),
    token: z.string().optional(),
    to: z
        .string()
        .refine((value) => isValidAddress(value))
        .optional()
        .catch(undefined),
    amount: z
        .union([z.string(), z.number().finite()])
        .transform((value) => String(value))
        .refine(isValidSendAmount)
        .optional()
        .catch(undefined),
});
