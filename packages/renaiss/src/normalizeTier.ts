const TIER_SYNONYMS: Record<string, string> = {
    LEGEND: 'LEGENDARY',
    'TOP PRIZE': 'TOP',
    TOP_PRIZE: 'TOP',
};

/** Upper-cases a tier name and folds synonyms: `'Tier s'` → `'S'`, `'legendary'` → `'LEGENDARY'`. */
export function normalizeTier(name: string | null | undefined): string {
    const tier = (name ?? '')
        .trim()
        .toUpperCase()
        .replace(/^TIER[\s_-]*/, '');
    return TIER_SYNONYMS[tier] ?? tier;
}
