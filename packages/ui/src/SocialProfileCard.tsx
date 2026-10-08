'use client';

import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { SocialEntityCardLink, SocialEntitySourceIcon } from '@dimensiondev/ui/SocialEntityCardLink';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { type SocialProfileCardData, socialProfileHref } from '#/socialEntityCardData.js';

export type { SocialProfileCardData } from '#/socialEntityCardData.js';
export { parseSocialProfilePayload } from '#/socialEntityCardData.js';

export interface SocialProfileCardProps {
    data: SocialProfileCardData;
    compact?: boolean;
    className?: string;
}

export const SocialProfileCard = memo(function SocialProfileCard({ data, compact, className }: SocialProfileCardProps) {
    return (
        <SocialEntityCardLink href={socialProfileHref(SITE_URL_OFFICIAL, data)} compact={compact} className={className}>
            <span className="flex items-center gap-2">
                <Avatar src={data.avatar} size={40} className="shrink-0 rounded-full" alt="" />
                <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex min-w-0 items-center gap-1.5">
                        <span className="text-main truncate text-sm font-bold leading-5">{data.displayName}</span>
                        <SocialEntitySourceIcon source={data.source} size={16} />
                    </span>
                    <span className="text-second truncate text-xs leading-4">@{data.handle}</span>
                </span>
            </span>
            {data.bio ? (
                <span className="text-main mt-2 line-clamp-2 break-words text-sm leading-5">{data.bio}</span>
            ) : null}
            {data.followerCount !== undefined || data.followingCount !== undefined ? (
                <span className="text-second mt-2 flex items-center gap-3 text-xs tabular-nums leading-4">
                    {data.followerCount !== undefined ? (
                        <span>
                            <Trans>{nFormatter(data.followerCount)} followers</Trans>
                        </span>
                    ) : null}
                    {data.followingCount !== undefined ? (
                        <span>
                            <Trans>{nFormatter(data.followingCount)} following</Trans>
                        </span>
                    ) : null}
                </span>
            ) : null}
        </SocialEntityCardLink>
    );
});
