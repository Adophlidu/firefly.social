'use client';

import { CHANNEL_TAB_TYPE } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { ChannelTabType } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import type { ComponentType, ReactNode } from 'react';
import { memo } from 'react';

export interface ChannelTabsLinkProps {
    href: string;
    className?: string;
    children?: ReactNode;
}

export interface ChannelTabsProps {
    channelId: string;
    source: SocialSource;
    currentTab: ChannelTabType;
    urlResolver: (channelId: string, source: SocialSource, tab: ChannelTabType) => string;
    LinkComponent: ComponentType<ChannelTabsLinkProps>;
}

const TAB_LABELS: Record<ChannelTabType, ReactNode> = {
    [ChannelTabType.Posts]: <Trans>Feed</Trans>,
    [ChannelTabType.Members]: <Trans>Members</Trans>,
    [ChannelTabType.Followers]: <Trans>Followers</Trans>,
};

export const ChannelTabs = memo<ChannelTabsProps>(function ChannelTabs({
    source,
    currentTab,
    channelId,
    urlResolver,
    LinkComponent,
}) {
    const tabTypes = CHANNEL_TAB_TYPE[source];

    if (tabTypes.length <= 1) return null;

    return (
        <nav className="flex h-11 gap-1.5 px-3">
            {tabTypes.map((tab) => (
                <LinkComponent
                    className={classNames(
                        'flex h-11 items-center border-b-4 px-4 text-base font-bold',
                        currentTab === tab ? 'border-highlight text-highlight' : 'text-third border-transparent',
                    )}
                    key={tab}
                    href={urlResolver(channelId, source, tab)}
                >
                    {TAB_LABELS[tab]}
                </LinkComponent>
            ))}
        </nav>
    );
});
