'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { skipToken, useQuery } from '@tanstack/react-query';

import { PredictionProfileCardUI } from '#/components/Prediction/PredictionProfileCardUI.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getPredictionPortfolio } from '#/providers/firefly/prediction/getPredictionPortfolio.js';

interface PredictionProfilesCardProps {
    address: string;
}

export function PredictionProfilesCard({ address }: PredictionProfilesCardProps) {
    const isEvmAddress = isValidAddressEthereum(address);
    const { data, isLoading } = useQuery({
        queryKey: ['bets', 'profiles', address.toLowerCase()],
        staleTime: STALE_TIMES.MINUTE_5,
        queryFn: isEvmAddress
            ? () => getPredictionPortfolio([address], { platform: PredictionPlatform.Polymarket })
            : skipToken,
    });

    if (!isEvmAddress) return null;

    const resultLength = data?.result?.length || 0;
    const height = isLoading ? 60 : Math.max(resultLength * 60 + (resultLength - 1) * 12, 0);

    return (
        <div
            className="space-y-3 transition-all duration-200 ease-in-out"
            style={{
                minHeight: height,
            }}
        >
            {isLoading ? (
                <div className="flex justify-evenly gap-3 rounded-xl bg-bg p-3">
                    <div className="flex flex-1 items-center gap-2 text-main">
                        <Skeleton className="size-8 shrink-0 rounded-full" />
                        <div className="flex h-9 flex-1 flex-col justify-between">
                            <Skeleton className="h-4 w-full max-w-[96px] shrink-0 rounded" />
                            <Skeleton className="h-4 w-1/2 max-w-[64px] rounded" />
                        </div>
                    </div>
                    <div className="flex h-9 flex-1 flex-col items-end justify-between">
                        <Skeleton className="h-4 w-1/2 max-w-[64px] shrink-0 rounded" />
                        <Skeleton className="ml-auto h-4 w-full max-w-[128px] rounded" />
                    </div>
                    <div className="flex h-9 flex-1 flex-col items-end justify-between">
                        <Skeleton className="h-4 w-1/2 max-w-[64px] shrink-0 rounded" />
                        <Skeleton className="ml-auto h-4 w-full max-w-[128px] rounded" />
                    </div>
                </div>
            ) : (
                data?.result?.map((profile) => (
                    <PredictionProfileCardUI
                        key={`${profile.platform}-${profile.wallet}`}
                        profile={profile}
                        className="bg-bg"
                    />
                ))
            )}
        </div>
    );
}
