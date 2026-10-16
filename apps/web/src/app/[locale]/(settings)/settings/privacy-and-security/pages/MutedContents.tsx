'use client';

import { MuteType } from '@dimensiondev/enums';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ContentCard } from '#/app/[locale]/(settings)/settings/privacy-and-security/pages/ContentCard.js';
import { Link } from '#/esm/Link.js';
import { useMuteMenuList } from '#/hooks/useMuteMenuList.js';

function resolveMutedContentHref(menu: { source: Parameters<typeof resolveSourceInUrl>[0]; type: MuteType }) {
    // wallet mutes aren't scoped by source — their own static route, no [source] segment
    if (menu.type === MuteType.Wallet) return '/settings/mutes/wallet';
    return `/settings/mutes/${resolveSourceInUrl(menu.source)}/${menu.type}`;
}

export const MutedContents = memo(function MutedContents() {
    const menus = useMuteMenuList();

    if (!menus.length) return null;

    return (
        <ContentCard
            label={<Trans>Muted contents</Trans>}
            description={<Trans>Manage the accounts, wallets, and clubs that you’ve muted.</Trans>}
        >
            <div className="w-full">
                {menus.map((menu) => (
                    <Link
                        className="-mx-3 mt-2 flex items-center justify-between rounded-md px-3 py-1 text-base text-main transition-colors hover:bg-bg"
                        key={`${menu.source}-${menu.type}`}
                        href={resolveMutedContentHref(menu)}
                    >
                        <span>{menu.name}</span>
                        <ChevronRightIcon width={24} height={24} />
                    </Link>
                ))}
            </div>
        </ContentCard>
    );
});
