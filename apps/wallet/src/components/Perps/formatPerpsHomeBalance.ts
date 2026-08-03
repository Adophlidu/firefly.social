import { formatPerpsBalance } from '@dimensiondev/perps-core/utils';

interface FormatPerpsHomeBalanceInput {
    accountOpened: boolean;
    portfolioValue?: string;
}

export function formatPerpsHomeBalance({ accountOpened, portfolioValue = '0' }: FormatPerpsHomeBalanceInput) {
    if (!accountOpened) return '$0';
    return formatPerpsBalance(portfolioValue);
}
