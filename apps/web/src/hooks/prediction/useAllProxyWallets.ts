import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { usePrivyWallets } from '#/hooks/usePrivyWallets.js';
import { getPredictionPortfolio } from '#/providers/firefly/prediction/getPredictionPortfolio.js';

export function useAllProxyWallets() {
    const {
        wallets: { evm },
    } = usePrivyWallets();
    const externalWallets = useMemo(() => (evm ? [evm.toLowerCase()] : []), [evm]);

    return useQuery({
        queryKey: ['get-bets-portfolio', ...externalWallets],
        enabled: !!externalWallets.length,
        queryFn() {
            return getPredictionPortfolio(externalWallets);
        },
        select(data) {
            return data.result.map((x) => x.proxy);
        },
    });
}
