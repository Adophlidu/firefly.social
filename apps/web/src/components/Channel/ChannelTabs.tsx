'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { ChannelTabType } from '@dimensiondev/enums';
import { ChannelTabs as GenericChannelTabs } from '@dimensiondev/ui/ChannelTabs';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { Link } from '#/esm/Link.js';
import { resolveChannelUrl } from '#/helpers/resolveChannelUrl.js';

interface ChannelTabsProps {
    channelId: string;
    source: SocialSource;
    currentTab: ChannelTabType;
}

const TAB_LABELS = {
    [ChannelTabType.Posts]: <Trans>Feed</Trans>,
    [ChannelTabType.Members]: <Trans>Members</Trans>,
    [ChannelTabType.Followers]: <Trans>Followers</Trans>,
};

export const ChannelTabs = memo<ChannelTabsProps>(function ChannelTabs(props) {
    return (
        <GenericChannelTabs {...props} urlResolver={resolveChannelUrl} tabLabels={TAB_LABELS} LinkComponent={Link} />
    );
});
