'use client';

import type { TokenPageProps } from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/types.js';
import { AsideAdvertisement } from '#/components/AsideAdvertisement.js';
import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';
import { TokenOverview } from '#/components/TokenProfile/TokenOverview/index.js';
import { useTokenPageParams } from '#/hooks/useTokenPageParams.js';

export default function TokenSidebarPage(props: TokenPageProps) {
    const { token, tokenAddress, tokenId, updatedChainId, isPending, isTokenPending } = useTokenPageParams(props);

    if (!isTokenPending && !token) {
        return <DefaultRightSidebarContent />;
    }

    return (
        <div className="flex flex-col pb-6">
            <AsideAdvertisement />
            <TokenOverview
                loading={isPending || isTokenPending}
                coinId={tokenId}
                chainId={updatedChainId}
                address={tokenAddress}
                className="mt-6"
            />
        </div>
    );
}
