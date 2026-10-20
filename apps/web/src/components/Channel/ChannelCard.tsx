'use client';

import { Source } from '@dimensiondev/enums';
import { type ChannelAudience, ChannelHoverCard } from '@dimensiondev/ui/hover-card/ChannelHoverCard';
import { EntityHoverCardSkeleton } from '@dimensiondev/ui/hover-card/EntityHoverCardSkeleton';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ToggleFollowChannelButton } from '#/components/Channel/ToggleFollowChannelButton.js';
import { Link } from '#/components/Link.js';
import { BioMarkup } from '#/components/Markup/BioMarkup.js';
import { getChannelUrl } from '#/helpers/getChannelUrl.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface ChannelCardProps {
    channel?: Channel | null;
    loading?: boolean;
}

function getAudience(source: Channel['source']): ChannelAudience {
    if (source === Source.Bsky) return 'likes';
    if (source === Source.Farcaster) return 'followers';
    return 'members';
}

export const ChannelCard = memo<ChannelCardProps>(function ChannelCard({ channel, loading }) {
    const isDarkMode = useIsDarkMode();

    if (loading) return <EntityHoverCardSkeleton />;
    if (!channel) return null;

    const hasLead = channel.source === Source.Bsky || channel.source === Source.Lens;
    const subtitle = hasLead ? (
        channel.lead?.handle ? (
            <Trans>By @{channel.lead.handle}</Trans>
        ) : null
    ) : (
        `/${channel.id}`
    );

    return (
        <ChannelHoverCard
            source={channel.source}
            name={channel.name}
            href={getChannelUrl(channel)}
            imageUrl={channel.imageUrl || undefined}
            subtitle={subtitle}
            description={
                channel.description ? <BioMarkup source={channel.source}>{channel.description}</BioMarkup> : null
            }
            followerCount={channel.followerCount ?? 0}
            audience={getAudience(channel.source)}
            action={
                <ToggleFollowChannelButton needRefetch channel={channel} className="h-9 min-h-9 w-full rounded-lg" />
            }
            isDark={isDarkMode}
            LinkComponent={Link}
        />
    );
});
