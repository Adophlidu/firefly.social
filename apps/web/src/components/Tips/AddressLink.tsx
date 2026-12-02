'use client';

import type { NetworkType } from '@dimensiondev/enums';
import { AddressLink as GenericAddressLink } from '@dimensiondev/ui/AddressLink';
import { useMemo } from 'react';

import { Link } from '#/components/Link.js';
import { resolveNetworkProvider } from '#/helpers/resolveNetworkProvider.js';

interface AddressLinkProps {
    address: string;
    chainId?: number;
    networkType: NetworkType;
    size?: number;
    className?: string;
}

export function AddressLink({ address, chainId, networkType, size = 16, className }: AddressLinkProps) {
    const addressLink = useMemo(() => {
        const network = resolveNetworkProvider(networkType);
        const targetChain = chainId ?? network.getChainId();
        if (!targetChain) return;
        return network.getAddressUrl(targetChain, address);
    }, [networkType, chainId, address]);

    return <GenericAddressLink addressLink={addressLink} size={size} className={className} LinkComponent={Link} />;
}
