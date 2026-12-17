import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { ContractCard } from '#/components/EmbedCards/ContractCard.js';
import { isAvailableAddress } from '#/components/EmbedCards/helpers.js';
import type { AddressCardProps } from '#/components/EmbedCards/types.js';
import { WalletCard } from '#/components/EmbedCards/WalletCard.js';
import { fireflyWalletProvider } from '#/providers/firefly/Wallet.js';

export const AddressCard = memo<AddressCardProps>(function AddressCard(props) {
    const address = props.address;
    const { data: detected } = useQuery({
        queryKey: ['detect-address', address.toLowerCase()],
        queryFn: () => fireflyWalletProvider.detectAddress(address),
        select: (data) => data?.list.find(isAvailableAddress),
    });
    const address_type = detected?.address_type;
    if (!address_type) return null;

    switch (address_type) {
        case 'eoa':
        case 'soa':
            return <WalletCard {...props} />;
        case 'contract':
            if (detected.contract_type === 'program' || detected.contract_type === 'unknown') return null;
            return <ContractCard contractType={detected.contract_type} chainId={+detected.chain_id} {...props} />;
        case 'unknown':
            return null;
        default:
            safeUnreachable(address_type);
            return null;
    }
});
