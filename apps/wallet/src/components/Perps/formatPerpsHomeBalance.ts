import BigNumber from 'bignumber.js';

interface FormatPerpsHomeBalanceInput {
    accountOpened: boolean;
    availableBalance?: string;
}

export function formatPerpsUsd(value: BigNumber.Value) {
    const truncated = new BigNumber(value).decimalPlaces(2, BigNumber.ROUND_DOWN);
    if (!truncated.isFinite()) return '--';
    const [integer, decimal = ''] = truncated.toFixed(2).split('.');
    return `$${integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${decimal}`;
}

export function formatPerpsHomeBalance({ accountOpened, availableBalance = '0' }: FormatPerpsHomeBalanceInput) {
    if (!accountOpened) return '$0';
    return formatPerpsUsd(availableBalance);
}
