import { PredictionPlatform, Source } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import type { Metadata } from 'next';

import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';
import { getPredictionProfilePageMetadata } from '#/providers/firefly/metadata/getPredictionProfilePageMetadata.js';

interface Props extends LayoutProps<{
    address: string;
}> {}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { address } = await props.params;
    return getPredictionProfilePageMetadata(address, PredictionPlatform.Polymarket, `/polymarket/profile/${address}`);
}

// Every /polymarket/profile/* route requires a signed-in user.
export default async function PolymarketProfileLayout(props: Props) {
    return (
        <LoginRequiredGuard source={Source.Posts} autoPrompt>
            {props.children}
        </LoginRequiredGuard>
    );
}
