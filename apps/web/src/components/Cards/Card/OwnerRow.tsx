'use client';

import type { RenaissCollectible } from '@dimensiondev/renaiss/types';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { useOwnerProfile } from '#/hooks/cards/useOwnerProfile.js';
import { useCopyText } from '#/hooks/useCopyText.js';

/** `955239…6741`: first 6 and last 4 digits of a long token id. */
export function formatTokenId(tokenId: string) {
    return tokenId.length > 13 ? `${tokenId.slice(0, 6)}...${tokenId.slice(-4)}` : tokenId;
}

interface CopyFieldProps {
    label: ReactNode;
    display: string;
    value: string;
    copyLabel: string;
}

const CopyField = memo(function CopyField({ label, display, value, copyLabel }: CopyFieldProps) {
    const [, copy] = useCopyText(value);

    return (
        <div className="flex min-w-0 flex-col">
            <span className="text-xs font-medium leading-4 text-third">{label}</span>
            <button
                type="button"
                aria-label={copyLabel}
                title={value}
                className="w-fit rounded text-left font-mono text-sm font-semibold leading-5 text-main underline underline-offset-2 outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-main"
                onClick={() => copy()}
            >
                {display}
            </button>
        </div>
    );
});

interface OwnerRowProps {
    collectible: Pick<RenaissCollectible, 'tokenId' | 'ownerAddress' | 'ownerBy' | 'owner'>;
    className?: string;
}

/** Owned by (avatar + name), the owner address and the token id, both copyable. */
export const OwnerRow = memo(function OwnerRow({ collectible, className }: OwnerRowProps) {
    const { t } = useLingui();
    const address = collectible.ownerBy?.address || collectible.ownerAddress || null;
    const renaissOwner = collectible.ownerBy?.username ? collectible.ownerBy : collectible.owner;
    const { profile } = useOwnerProfile(address, renaissOwner);

    const owner = profile ? (
        <div className="flex items-center gap-2">
            <Avatar src={profile.avatarUrl} size={38} alt={profile.displayName} className="shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-col">
                <span className="text-xs font-medium leading-4 text-third">
                    <Trans>Owned by</Trans>
                </span>
                <span className="max-w-[180px] truncate text-sm font-semibold leading-5 text-main">
                    {profile.displayName}
                </span>
            </div>
        </div>
    ) : null;

    return (
        <div className={cn('flex flex-wrap items-center gap-x-6 gap-y-3', className)}>
            {owner && profile?.href ? (
                <Link
                    href={profile.href}
                    className="rounded-lg outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-main"
                >
                    {owner}
                </Link>
            ) : (
                owner
            )}
            {address ? (
                <CopyField
                    label={<Trans>Address</Trans>}
                    display={formatAddressEthereum(address, 4)}
                    value={address}
                    copyLabel={t`Copy address`}
                />
            ) : null}
            <CopyField
                label={<Trans>Token ID</Trans>}
                display={formatTokenId(collectible.tokenId)}
                value={collectible.tokenId}
                copyLabel={t`Copy token ID`}
            />
        </div>
    );
});
