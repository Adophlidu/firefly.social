import { formatPerpsBalance } from '@dimensiondev/perps-core/utils';

export function formatPerpsAccountBalance(value?: string) {
    const formatted = formatPerpsBalance(value);
    return formatted === '--' ? '$--' : formatted;
}
