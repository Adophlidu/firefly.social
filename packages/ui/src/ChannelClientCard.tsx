'use client';

import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { SocialEntityCardLink, SocialEntitySourceIcon } from '@dimensiondev/ui/SocialEntityCardLink';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { type ChannelCardData, channelHref } from '#/socialEntityCardData.js';

export type { ChannelCardData } from '#/socialEntityCardData.js';
export { parseChannelCardPayload } from '#/socialEntityCardData.js';

export interface ChannelClientCardProps {
    data: ChannelCardData;
    compact?: boolean;
    className?: string;
}

export const ChannelClientCard = memo(function ChannelClientCard({ data, compact, className }: ChannelClientCardProps) {
    return (
        <SocialEntityCardLink href={channelHref(SITE_URL_OFFICIAL, data)} compact={compact} className={className}>
            <span className="flex items-center gap-2">
                <Avatar src={data.image} size={40} className="shrink-0 rounded-lg" alt="" />
                <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex min-w-0 items-center gap-1.5">
                        <span className="text-main truncate text-sm font-bold leading-5">{data.name}</span>
                        <SocialEntitySourceIcon source={data.source} size={16} />
                    </span>
                    {data.followerCount !== undefined ? (
                        <span className="text-second truncate text-xs tabular-nums leading-4">
                            <Trans>{nFormatter(data.followerCount)} members</Trans>
                        </span>
                    ) : null}
                </span>
            </span>
            {data.description ? (
                <span className="text-main mt-2 line-clamp-2 break-words text-sm leading-5">{data.description}</span>
            ) : null}
        </SocialEntityCardLink>
    );
});
