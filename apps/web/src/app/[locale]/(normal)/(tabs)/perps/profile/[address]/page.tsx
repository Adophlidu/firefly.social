import type { LayoutProps } from '@dimensiondev/types';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { notFound } from 'next/navigation.js';

import { PerpsProfilePage } from '#/components/Perps/PerpsProfilePage.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

interface Props extends LayoutProps<{
    address: string;
}> {}

export default async function Page(props: Props) {
    const { address } = await props.params;
    if (!FEATURE_FLAGS.perpetuals || !isValidAddressEthereum(address)) notFound();

    return <PerpsProfilePage address={address} />;
}
