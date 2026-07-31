import { formatPerpsBalance } from '@dimensiondev/perps-core/utils';

interface FormatPerpsHomeBalanceInput {
    accountOpened: boolean;
    availableBalance?: string;
}

export function formatPerpsHomeBalance({ accountOpened, availableBalance = '0' }: FormatPerpsHomeBalanceInput) {
    if (!accountOpened) return '$0';
    return formatPerpsBalance(availableBalance);
}
