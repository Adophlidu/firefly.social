import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { formatPolymarketNumber } from '#/components/Polymarket/formatPolymarketNumber.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getVolumeTraded } from '#/providers/prediction/polymarket/getVolumeTraded.js';

interface PolymarketVolumeTradedProps {
    address: string;
    proxyAddress?: string;
}

export const PolymarketVolumeTraded = memo<PolymarketVolumeTradedProps>(function PolymarketVolumeTraded({
    address,
    proxyAddress,
}) {
    const { data, isLoading } = useQuery({
        queryKey: ['polymarket', 'volume-traded', address.toLowerCase()],
        staleTime: STALE_TIMES.MINUTE_5,
        queryFn: () => getVolumeTraded(proxyAddress || address),
    });

    if (isLoading) return <Skeleton className="inline-block h-3 w-16 rounded-sm" />;
    if (!data) return '0';
    return formatPolymarketNumber(data, { symbol: '' });
});
