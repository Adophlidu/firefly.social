import SmallFireflyAvatar from '@dimensiondev/assets/small-firefly.svg';
import { WalletProfileDataSource } from '@dimensiondev/enums';
import type { WalletProfile } from '@dimensiondev/types/firefly';
import { Badge } from '@dimensiondev/ui/Badge';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { AddressLink } from '#/components/Tips/AddressLink.js';
import type { FireflyTipsProfile } from '#/providers/types/Firefly.js';

const ADDRESS_TAIL_LENGTH = 6;

/** Shows as much of the address as the row has room for, and cuts the middle (never the end) when it does not fit. */
function FittedAddress({ address, className }: { address: string; className?: string }) {
    const full = formatAddress(address);
    return (
        <span className={cn('flex min-w-0', className)} title={full}>
            <span className="truncate">{full.slice(0, -ADDRESS_TAIL_LENGTH)}</span>
            <span className="shrink-0">{full.slice(-ADDRESS_TAIL_LENGTH)}</span>
        </span>
    );
}

interface RecipientInfoProps {
    recipient: FireflyTipsProfile;
    showAddressLink?: boolean;
}

export const RecipientInfo = memo<RecipientInfoProps>(function RecipientInfo({ recipient, showAddressLink = false }) {
    const origin = recipient.__origin__ as WalletProfile | null;
    const isPrimary = !!origin?.isDefault;
    const isFireflyWallet = origin?.dataSource === WalletProfileDataSource.Privy;

    return (
        <div className="min-w-0 flex-1 text-left">
            <div className="flex min-w-0 items-center gap-1.5">
                {recipient.ens ? (
                    <span className="truncate text-medium font-bold text-main">{recipient.ens}</span>
                ) : (
                    <FittedAddress address={recipient.address} className="text-medium font-bold text-main" />
                )}
                {isPrimary ? (
                    <Badge tone="highlight" size="sm" className="shrink-0">
                        <Trans>Primary</Trans>
                    </Badge>
                ) : null}
                {isFireflyWallet ? (
                    <SmallFireflyAvatar
                        width={14}
                        height={14}
                        className="shrink-0"
                        aria-label={t`Firefly wallet`}
                        role="img"
                    />
                ) : null}
                {showAddressLink ? (
                    <span className="flex shrink-0 text-second hover:text-main">
                        <AddressLink size={14} address={recipient.address} networkType={recipient.networkType} />
                    </span>
                ) : null}
            </div>
            {recipient.ens ? (
                <FittedAddress address={recipient.address} className="mt-0.5 text-small leading-[18px] text-second" />
            ) : null}
        </div>
    );
});
