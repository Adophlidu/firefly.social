'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';

import { useEnsName } from '#/hooks/useEnsName.js';

interface WalletEnsNameProps {
    address: string;
}

export function WalletEnsName({ address }: WalletEnsNameProps) {
    const { data, isLoading } = useEnsName(address, isValidAddressEthereum(address));

    if (isLoading) return <LoadingIcon className="ml-2 inline-block" size="sm" />;

    return <span className="ml-2 text-base text-second">{data || formatAddress(address, 6, 2, false)}</span>;
}
