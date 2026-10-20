import SmallFireflyAvatar from '@dimensiondev/assets/small-firefly.svg';
import { WalletProfileDataSource } from '@dimensiondev/enums';
import type { WalletProfile } from '@dimensiondev/types/firefly';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { AddressLink } from '#/components/Tips/AddressLink.js';
import type { FireflyTipsProfile } from '#/providers/types/Firefly.js';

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
                <span className="truncate text-medium font-bold text-main">
                    {recipient.ens || formatAddress(recipient.address, 6)}
                </span>
                {isPrimary ? (
                    <span className="shrink-0 rounded bg-highlight/10 px-1.5 text-[10px] font-semibold leading-4 text-highlight">
                        <Trans>Primary</Trans>
                    </span>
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
                <p className="mt-0.5 truncate text-[13px] leading-[18px] text-second">
                    {formatAddress(recipient.address, 4)}
                </p>
            ) : null}
        </div>
    );
});
