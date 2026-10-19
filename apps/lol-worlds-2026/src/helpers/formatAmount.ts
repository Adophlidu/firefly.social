export function formatAmount(value: number, fractionDigits = 1): string {
    if (!Number.isFinite(value)) return '0';

    const fixed = value.toFixed(fractionDigits);
    const [intPart, decimalPart] = fixed.split('.');
    const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decimalPart ? `${withCommas}.${decimalPart}` : withCommas;
}

export function formatSignedUsd(value: number, fractionDigits = 1): string {
    const sign = value >= 0 ? '+' : '-';
    return `${sign}$${formatAmount(Math.abs(value), fractionDigits)}`;
}

export function formatRewardAmount(value: number): string {
    const abs = Math.abs(value);
    if (abs >= 1000) return formatSignedUsd(value, 0);
    return formatSignedUsd(value, 1);
}
