'use client';

import type { ChannelTabType, SocialSource } from '@dimensiondev/enums';
import { ChannelTabs as GenericChannelTabs } from '@dimensiondev/ui/ChannelTabs';
import { memo } from 'react';

import { Link } from '#/esm/Link.js';
import { resolveChannelUrl } from '#/helpers/resolveChannelUrl.js';

interface ChannelTabsProps {
    channelId: string;
    source: SocialSource;
    currentTab: ChannelTabType;
}

export const ChannelTabs = memo<ChannelTabsProps>(function ChannelTabs(props) {
    return (
        <GenericChannelTabs
            {...props}
            urlResolver={resolveChannelUrl}
            LinkComponent={Link}
            // Phones: pinned under the club title bar (60px), which is pinned under the app header.
            className="transition-[top] duration-200 motion-reduce:transition-none max-md:sticky max-md:top-[calc(var(--mobile-header-offset,54px)+60px)] max-md:z-20"
        />
    );
});
