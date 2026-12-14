import { z } from 'zod/v3';

/**
 * Search params shared by every /deposit/* route. TanStack replaces the merged
 * search object when a child defines its own schema, so each route re-declares
 * this schema or its params silently drop on child navigation.
 */
export const depositSearchSchema = z.object({
    /**
     * Sub-account being funded; defaults to tokens on the index redirector.
     * predictions/perps run the shared whitelist QR flow (FW-8386); `cards`
     * redirects to Transfer as Tokens → Cards (FW-8222).
     */
    account: z.enum(['tokens', 'predictions', 'perps', 'cards']).optional(),
    /** Deposit token (whitelist accounts): a whitelisted token address. */
    token: z.string().optional(),
    /** Deposit network chain id. */
    chain: z.coerce.number().optional(),
});
