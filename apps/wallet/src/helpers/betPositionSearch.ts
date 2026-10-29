import { z } from 'zod/v3';

// TanStack Router JSON-parses every search value. Links that go through the bridge
// NAVIGATE handler are safe: the router stringifies the raw string and quotes an
// all-digit token id itself. A raw URL typed or pasted directly skips that step, so the
// token id arrives as a number; accept it only while it is exact, since a float that
// already lost digits can never match a position.
const identifier = z
    .union([z.string().min(1), z.number().int().safe()])
    .transform((value) => String(value))
    .optional();

/** Only identifiers travel in `/bet/position` links; the wallet re-fetches the position itself. */
export const betPositionSearchSchema = z.object({
    conditionId: identifier,
    tokenId: identifier,
    action: z.string().optional(),
});
