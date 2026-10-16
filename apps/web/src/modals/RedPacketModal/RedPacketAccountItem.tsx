import { NetworkType, Source } from '@dimensiondev/enums';
import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { memo } from 'react';

import { Link } from '#/esm/Link.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { resolvePlatformProfileUrl } from '#/helpers/resolvePlatformProfile.js';
import type { PlatformType } from '#/providers/types/FireflyRedPacket.js';

interface Props {
    address?: string;
    ens?: string;
    isDarkFont?: boolean;
    shareFrom?: string;
    networkType?: NetworkType;
    platform?: PlatformType;
    platformId?: string;
}

export const RedPacketAccountItem = memo(function RedPacketAccountItem({
    address,
    ens,
    shareFrom,
    platform,
    isDarkFont,
    platformId,
    networkType = NetworkType.Ethereum,
}: Props) {
    const isAddress_ = networkType === NetworkType.Ethereum ? isValidAddressEthereum(address) : true;
    const addressLink = isAddress_ ? getProfileUrl({ source: Source.Wallet, profileId: address }) : null;
    const profileLink =
        shareFrom && platform && !isValidAddressEthereum(shareFrom)
            ? resolvePlatformProfileUrl(platform, shareFrom)
            : null;

    if (!address && !shareFrom) return null;

    return (
        <div
            className={classNames('flex items-center gap-1 text-[14px] leading-[18px]', {
                'text-lightTextMain': !!isDarkFont,
            })}
        >
            <div>
                {shareFrom
                    ? `@${shareFrom.replace(/^@+/g, '')}`
                    : ens
                      ? ens
                      : address
                        ? formatAddress(address, 4)
                        : null}
            </div>
            {addressLink || profileLink ? (
                <Link
                    type="button"
                    className="h-4 cursor-pointer border-none bg-none p-0"
                    href={profileLink ?? addressLink ?? ''}
                    target="_blank"
                >
                    <ExternalLinkIcon className="size-4 text-second" />
                </Link>
            ) : null}
        </div>
    );
});
