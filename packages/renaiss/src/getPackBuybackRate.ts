import type { CardPackWithTiers } from '#/types.js';

/**
 * The instant buyback rate a pack advertises, as renaiss.xyz shows it: the best tier of its
 * `buybackConfig` (`90%` for 90 / 85 / 50), which applies right after the pull. `--` without a config:
 * the pack list has none, only the pack detail does.
 */
export function formatPackBuybackRate(pack: Partial<Pick<CardPackWithTiers, 'buybackConfig'>>): string {
    const percentages = (pack.buybackConfig ?? []).map((tier) => tier.buybackPercentage);
    return percentages.length ? `${Math.max(...percentages)}%` : '--';
}
