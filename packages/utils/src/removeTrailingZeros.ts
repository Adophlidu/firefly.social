export interface RemoveTrailingZerosOptions {
    /**
     * When the stripped result still has a fractional part shorter than this,
     * pad with zeros. All-zero fractions are still removed entirely
     * (e.g. `"1.00"` → `"1"` even with `minFractionDigits: 2`).
     */
    minFractionDigits?: number;
}

/**
 * Remove trailing zeros from a decimal string.
 *
 * With `minFractionDigits: 2` (USD-style):
 * - `"1.00"` → `"1"`
 * - `"1.10"` → `"1.10"`
 * - `"1.500"` → `"1.50"`
 */
export function removeTrailingZeros(str: string, options: RemoveTrailingZerosOptions = {}) {
    let stripped = str.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    if (stripped === '0') return '0';

    const min = options.minFractionDigits;
    if (min === undefined || min <= 0) return stripped;

    const strippedDot = stripped.indexOf('.');
    if (strippedDot === -1) return stripped;

    const decimals = stripped.length - strippedDot - 1;
    if (decimals < min) {
        stripped = stripped + '0'.repeat(min - decimals);
    }

    return stripped;
}
