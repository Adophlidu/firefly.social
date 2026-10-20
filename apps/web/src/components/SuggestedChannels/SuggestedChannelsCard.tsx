'use client';

import { ExploreType } from '@dimensiondev/enums';
import { AsideTitle } from '@dimensiondev/ui/AsideTitle';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';

import { ChannelTippy } from '#/components/Channel/ChannelTippy.js';
import { Link } from '#/components/Link.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getChannelUrl } from '#/helpers/getChannelUrl.js';
import { getSuggestedChannelsSeed } from '#/helpers/getSuggestedChannelsSeed.js';
import { resolveExploreUrl } from '#/helpers/resolveExploreUrl.js';
import { useFireflyAccountId } from '#/hooks/useFireflyAccountId.js';
import { getTrendingChannels } from '#/providers/firefly/worker/getTrendingChannels.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

function SuggestedChannelItem({ channel }: { channel: Channel }) {
    return (
        <ChannelTippy channel={channel}>
            <Link
                className="inline-flex h-6 items-center gap-1 rounded-full bg-lightBottom px-3 dark:bg-primaryBottom"
                href={getChannelUrl(channel)}
            >
                <Avatar className="rounded-full" src={channel.imageUrl} size={15} alt={channel.name} />
                <span className="text-medium font-bold text-main">{channel.name}</span>
                <SocialSourceIcon mono source={channel.source} size={15} className="shrink-0 text-secondary" />
            </Link>
        </ChannelTippy>
    );
}

export function SuggestedChannelsCard() {
    const seed = getSuggestedChannelsSeed(useFireflyAccountId());
    const { data, isLoading, isError } = useQuery({
        queryKey: ['suggest-channels', seed],
        staleTime: STALE_TIMES.MINUTE_5,

        queryFn: () => getTrendingChannels(seed),
    });

    if (isError) return null;
    if (isLoading) return <CardSkeleton height={160} />;
    if (!data?.length) return null;

    return (
        <section>
            <AsideTitle
                caption={<Trans>Trending Clubs</Trans>}
                more={
                    <Link className="text-medium text-highlight" href={resolveExploreUrl(ExploreType.TopChannels)}>
                        <Trans>More</Trans>
                    </Link>
                }
            />
            <div className="flex flex-wrap gap-2.5 rounded-xl bg-lightBg p-3">
                {data.map((channel) => (
                    <SuggestedChannelItem key={channel.id} channel={channel} />
                ))}
            </div>
        </section>
    );
}
