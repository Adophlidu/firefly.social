import type { LayoutProps } from '@dimensiondev/types';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import type { Metadata } from 'next';

import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';

interface Props extends LayoutProps<{
    address: string;
}> {}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { address } = await props.params;
    return createSiteMetadata(RouteResolver.perpsProfile(address), {
        // `View <name> on Firefly` is the title shape the mobile header shortens to the name.
        title: `View ${formatAddress(address, 4)} Perps on Firefly`,
        description:
            'Win rate, PnL, open positions and recent trades of this Hyperliquid trader. Powered by Hyperliquid.',
    });
}

export default function PerpsProfileLayout(props: Props) {
    return props.children;
}
