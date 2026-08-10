'use client';

import { ChannelTabType, Source } from '@dimensiondev/enums';
import { ChannelTabs } from '@dimensiondev/ui/ChannelTabs';
import { memo } from 'react';

import { DemoAnchor } from '#/components/catalog/DemoAnchor.js';

const TAB_LABELS = {
    [ChannelTabType.Posts]: 'Feed',
    [ChannelTabType.Members]: 'Members',
    [ChannelTabType.Followers]: 'Followers',
};

export const ChannelTabsDemo = memo(function ChannelTabsDemo() {
    return (
        <ChannelTabs
            channelId="demo-channel"
            source={Source.Farcaster}
            currentTab={ChannelTabType.Posts}
            urlResolver={(channelId, source, tab) => `#${channelId}-${source}-${tab}`}
            tabLabels={TAB_LABELS}
            LinkComponent={DemoAnchor}
        />
    );
});
