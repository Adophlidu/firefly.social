import { memo } from 'react';

import type { DomainCardProps } from '#/components/EmbedCards/types.js';
import { WalletCard } from '#/components/EmbedCards/WalletCard.js';
import { useEnsAddress } from '#/hooks/useEnsAddress.js';

export const DomainCard = memo<DomainCardProps>(function DomainCard({ domain, ...rest }) {
    const { data: address } = useEnsAddress(domain);
    if (!address) return null;

    return <WalletCard address={address} domain={domain} {...rest} />;
});
