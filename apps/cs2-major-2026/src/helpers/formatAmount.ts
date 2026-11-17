function withCommas(value: number, fractionDigits: number): string {
    if (!Number.isFinite(value)) return '0';
    const [intPart, decimalPart] = value.toFixed(fractionDigits).split('.');
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decimalPart ? `${grouped}.${decimalPart}` : grouped;
}

/** `$1,250` for whole amounts, `$12.50` otherwise. */
export function formatUsd(value: number): string {
    return `$${withCommas(value, Number.isInteger(value) ? 0 : 2)}`;
}

/** Signed PnL as in Figma: cents below $1,000 (`+$246.90`), whole dollars above (`+$1,213,804`). */
export function formatPnl(value: number): string {
    const sign = value < 0 ? '-' : '+';
    const abs = Math.abs(value);
    return `${sign}$${withCommas(abs, abs >= 1000 ? 0 : 2)}`;
}
