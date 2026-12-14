import type { RenaissNetwork } from '#/types.js';

/**
 * TanStack Query keys of the Cards (Renaiss) data, scoped by network so mainnet and testnet never
 * share a cache entry. apps/web and apps/wallet build theirs from the same factory, so the prefixes
 * (and the invalidations that match on them) agree.
 */
export function createCardsQueryKeys(network: RenaissNetwork) {
    return {
        all: ['cards', network] as const,
        packs: (stage?: string) => ['cards', network, 'packs', stage ?? 'all'] as const,
        pack: (slug: string) => ['cards', network, 'pack', slug] as const,
        packContents: (slug: string, tier?: string) =>
            ['cards', network, 'pack', slug, 'contents', tier ?? 'all'] as const,
        pullHistory: (slug: string) => ['cards', network, 'pack', slug, 'pull-history'] as const,
        card: (tokenId: string) => ['cards', network, 'card', tokenId] as const,
        account: (profileId?: string | number) =>
            ['cards', network, 'account', profileId ? String(profileId) : 'anonymous'] as const,
        user: (address: string) => ['cards', network, 'user', address.toLowerCase()] as const,
        funding: (safe?: string) => ['cards', network, 'funding', safe?.toLowerCase() ?? null] as const,
        offers: (safe?: string) => ['cards', network, 'offers', safe?.toLowerCase() ?? null] as const,
        /** Every account's offers (a prefix of `offers`), for an invalidation that knows no address. */
        offersAll: () => ['cards', network, 'offers'] as const,
        myCards: (safe?: string) => ['cards', network, 'my-cards', safe?.toLowerCase() ?? null] as const,
        activities: (safe?: string) => ['cards', network, 'activities', safe?.toLowerCase() ?? null] as const,
    };
}

export type CardsQueryKeys = ReturnType<typeof createCardsQueryKeys>;
