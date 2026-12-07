export function formatPercent(value: number) {
    if (value > 0 && value < 1) return '<1%';
    return `${Math.round(value)}%`;
}
