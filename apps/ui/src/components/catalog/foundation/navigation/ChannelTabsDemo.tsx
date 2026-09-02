'use client';

import { ChannelTabType, Source } from '@dimensiondev/enums';
import { ChannelTabs } from '@dimensiondev/ui/ChannelTabs';
import { memo } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

export const ChannelTabsDemo = memo(function ChannelTabsDemo() {
    return (
        <ChannelTabs
            channelId="demo-channel"
            source={Source.Farcaster}
            currentTab={ChannelTabType.Posts}
            urlResolver={(channelId, source, tab) => `#${channelId}-${source}-${tab}`}
            LinkComponent={DemoAnchor}
        />
    );
});
