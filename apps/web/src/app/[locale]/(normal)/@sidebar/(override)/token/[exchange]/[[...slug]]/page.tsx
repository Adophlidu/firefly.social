'use client';

import { Section } from '@dimensiondev/ui/Section';

import type { TokenPageProps } from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/types.js';
import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';
import { HomeAdvertisement } from '#/components/HomeAdvertisement.js';
import { TokenOverview } from '#/components/TokenProfile/TokenOverview/index.js';
import { useTokenPageParams } from '#/hooks/useTokenPageParams.js';

export default function TokenSidebarPage(props: TokenPageProps) {
    const { token, tokenAddress, tokenId, updatedChainId, isPending, isTokenPending } = useTokenPageParams(props);

    if (!isTokenPending && !token) {
        return <DefaultRightSidebarContent />;
    }

    return (
        <div className="flex flex-col pb-6">
            <Section title="Advertisement" className="mt-[26px]">
                <HomeAdvertisement />
            </Section>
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
