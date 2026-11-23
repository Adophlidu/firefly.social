'use client';

import { CHANNEL_TAB_TYPE } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { ChannelTabType } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import type { ComponentType, MouseEvent, ReactNode } from 'react';
import { memo } from 'react';

import { UnderlineTab, UnderlineTabs } from '#/UnderlineTabs.js';

export interface ChannelTabsLinkProps {
    href: string;
    className?: string;
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    children?: ReactNode;
}

export interface ChannelTabsProps {
    channelId: string;
    source: SocialSource;
    currentTab: ChannelTabType;
    urlResolver: (channelId: string, source: SocialSource, tab: ChannelTabType) => string;
    LinkComponent: ComponentType<ChannelTabsLinkProps>;
    /** Extra classes for the strip, e.g. to pin it under the page header. */
    className?: string;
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
    className,
}) {
    const tabTypes = CHANNEL_TAB_TYPE[source];

    if (tabTypes.length <= 1) return null;

    return (
        <UnderlineTabs sticky={false} size="md" className={className}>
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
