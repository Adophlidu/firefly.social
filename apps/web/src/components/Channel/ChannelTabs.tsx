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
            // Phones: pinned under the club title bar (60px).
            className="max-md:sticky max-md:top-[60px] max-md:z-20"
        />
    );
});
