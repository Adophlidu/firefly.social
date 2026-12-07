const COMPACT_THRESHOLD = 1_000_000;

// en-US on purpose: `$1.85B` reads the same in every locale.
const compactFormatter = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    // Always two decimals, so amounts line up in a column.
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});
const exactFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

interface FormatCompactUsdOptions {
    /** Prefixes positive amounts with `+`. */
    signed?: boolean;
}

/** Whole dollars, abbreviated from $1M (`$1.85B`), plus the unabbreviated amount for a tooltip. */
export function formatCompactUsd(
    value: string | number | undefined,
    { signed = false }: FormatCompactUsdOptions = {},
): { display: string; exact: string } {
    const parsed = Number(value ?? 0);
    const amount = Number.isFinite(parsed) ? parsed : 0;
    const magnitude = Math.round(Math.abs(amount));
    const sign = magnitude === 0 ? '' : amount < 0 ? '-' : signed ? '+' : '';
    const exact = `${sign}$${exactFormatter.format(magnitude)}`;

    return {
        display: magnitude >= COMPACT_THRESHOLD ? `${sign}$${compactFormatter.format(magnitude)}` : exact,
        exact,
    };
}
