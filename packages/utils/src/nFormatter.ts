import { truncateDecimal } from '#/truncateDecimal.js';

/**
 * Returns the specified number as a string with commas added to separate groups of three digits.
 */
export function humanize(number: number): string {
    if (typeof number !== 'number' || isNaN(number)) {
        return '';
    }

    return number.toLocaleString();
}

/**
 * Formats a number by abbreviating it using SI unit prefixes.
 *
 * @param num The number to format.
 * @param digits The number of digits to show after the decimal point. Default is 1.
 * @param useFloor If true, uses Math.floor for rounding down; otherwise uses toFixed for rounding. Default is false.
 * @returns The formatted number as a string with the appropriate prefix.
 */
export function nFormatter(num: number, digits = 1, useFloor = false, clip = false): string {
    if (typeof num !== 'number' || isNaN(num)) {
        return '0';
    }

    const lookup = [
        { value: 1, symbol: '' },
        { value: 1e3, symbol: 'k' },
        { value: 1e6, symbol: 'M' },
        { value: 1e9, symbol: 'B' },
        { value: 1e12, symbol: 'T' },
        { value: 1e15, symbol: 'P' },
        { value: 1e18, symbol: 'E' },
    ];

    const rx = /\.0+$|(\.\d*[1-9])0+$/;

    const formatToDigits = (value: number, decimalPlaces: number): string => {
        const factor = Math.pow(10, decimalPlaces);
        const floored = useFloor ? Math.floor(value * factor) / factor : value;
        return !clip
            ? floored.toFixed(decimalPlaces).replace(rx, '$1')
            : truncateDecimal(floored, decimalPlaces).replace(rx, '$1');
    };

    if (num < 1 && num > 0) {
        return formatToDigits(num, digits);
    }

    const item = [...lookup].reverse().find(function (item) {
        return num >= item.value;
    });

    return item ? (num < 1000 ? humanize(num) : formatToDigits(num / item.value, digits) + item.symbol) : '0';
}

const COMPACT_TIERS = [
    { value: 1_000n, symbol: 'k' },
    { value: 1_000_000n, symbol: 'M' },
    { value: 1_000_000_000n, symbol: 'B' },
    { value: 1_000_000_000_000n, symbol: 'T' },
    { value: 1_000_000_000_000_000n, symbol: 'P' },
    { value: 1_000_000_000_000_000_000n, symbol: 'E' },
] as const;

/**
 * Abbreviates an integer count with SI prefixes (`1.5k`, `5M`), including negatives.
 * Decimal integer strings stay exact past `Number.MAX_SAFE_INTEGER`. Amounts under
 * 1,000 stay plain. A non-integer number uses `nFormatter`; other invalid input
 * returns the original string, or `"0"`.
 */
export function formatCompactCount(value: string | number | bigint): string {
    if (typeof value === 'number' && !Number.isSafeInteger(value)) {
        return Number.isFinite(value) ? nFormatter(value) : '0';
    }

    const amount = toInteger(value);
    if (amount === null) return typeof value === 'string' ? value : '0';

    const negative = amount < 0n;
    const body = formatMagnitude(negative ? -amount : amount);
    return negative ? `-${body}` : body;
}

function toInteger(value: string | number | bigint): bigint | null {
    if (typeof value === 'bigint') return value;
    if (typeof value === 'number') return Number.isSafeInteger(value) ? BigInt(value) : null;
    if (!/^-?\d+$/.test(value)) return null;

    try {
        return BigInt(value);
    } catch {
        return null;
    }
}

/** One decimal place, half up. `999.95k` promotes to `1M` instead of `1000k`. */
function formatMagnitude(abs: bigint): string {
    const tierIndex = compactTierIndex(abs);
    if (tierIndex < 0) return abs.toString();

    const tier = COMPACT_TIERS[tierIndex];
    let tenths = (abs * 10n + tier.value / 2n) / tier.value;
    let symbol: string = tier.symbol;
    const next = COMPACT_TIERS[tierIndex + 1];
    if (tenths >= 10_000n && next) {
        tenths = (tenths + 500n) / 1_000n;
        symbol = next.symbol;
    }

    const whole = tenths / 10n;
    const fraction = tenths % 10n;
    return fraction === 0n ? `${whole}${symbol}` : `${whole}.${fraction}${symbol}`;
}

function compactTierIndex(abs: bigint) {
    for (let index = COMPACT_TIERS.length - 1; index >= 0; index -= 1) {
        if (abs >= COMPACT_TIERS[index].value) return index;
    }

    return -1;
}
