'use client';

import { CHANNEL_TAB_TYPE } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { ChannelTabType } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import type { ComponentType, ReactNode } from 'react';
import { memo } from 'react';

import { UnderlineTab, UnderlineTabs } from '#/UnderlineTabs.js';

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
        <UnderlineTabs sticky={false} size="md">
            {tabTypes.map((tab) => (
                <UnderlineTab
                    component={LinkComponent}
                    active={currentTab === tab}
                    key={tab}
                    href={urlResolver(channelId, source, tab)}
                >
                    {TAB_LABELS[tab]}
                </UnderlineTab>
            ))}
        </UnderlineTabs>
    );
});
