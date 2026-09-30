'use client';

import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { SocialEntityCardLink, SocialEntitySourceIcon } from '@dimensiondev/ui/SocialEntityCardLink';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { memo } from 'react';

import { type SocialPostCardData, socialPostHref } from '#/socialEntityCardData.js';

export type { SocialPostCardData } from '#/socialEntityCardData.js';
export { parseSocialPostPayload } from '#/socialEntityCardData.js';

export interface SocialPostCardProps {
    data: SocialPostCardData;
    compact?: boolean;
    className?: string;
}

function Thumbnail({ src }: { src: string }) {
    const resource = useResourceFallback([src]);
    if (resource.failed) return null;
    return (
        // Post media comes from each network's CDN, not the Next image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={resource.src}
            alt=""
            className="bg-bg size-16 shrink-0 rounded-lg border object-cover"
            onError={resource.onError}
            onLoad={resource.onLoad}
        />
    );
}

export const SocialPostCard = memo(function SocialPostCard({ data, compact, className }: SocialPostCardProps) {
    const image = data.media.find((media) => media.kind === 'image');
    const { stats } = data;

    return (
        <SocialEntityCardLink href={socialPostHref(SITE_URL_OFFICIAL, data)} compact={compact} className={className}>
            <span className="flex items-center gap-1.5">
                <Avatar src={data.author.avatar} size={20} className="shrink-0 rounded-full" alt="" />
                <span className="text-main truncate text-sm font-bold leading-5">{data.author.displayName}</span>
                <span className="text-second min-w-0 truncate text-xs leading-4">@{data.author.handle}</span>
                <span className="ml-auto" />
                <SocialEntitySourceIcon source={data.source} />
            </span>
            <span className="mt-1.5 flex gap-2">
                {data.text ? (
                    <span className="text-main line-clamp-3 min-w-0 flex-1 whitespace-pre-line break-words text-sm leading-5">
                        {data.text}
                    </span>
                ) : (
                    <span className="text-second flex-1 text-sm leading-5">
                        <Trans>Media post</Trans>
                    </span>
                )}
                {image ? <Thumbnail src={image.url} /> : null}
            </span>
            {data.createdAt || stats ? (
                <span className="text-second mt-1.5 flex items-center gap-3 text-xs tabular-nums leading-4">
                    {data.createdAt ? <span>{dayjs(data.createdAt).format('MMM D, YYYY')}</span> : null}
                    {stats?.replies !== undefined ? (
                        <span>
                            <Trans>{nFormatter(stats.replies)} replies</Trans>
                        </span>
                    ) : null}
                    {stats?.reposts !== undefined ? (
                        <span>
                            <Trans>{nFormatter(stats.reposts)} reposts</Trans>
                        </span>
                    ) : null}
                    {stats?.likes !== undefined ? (
                        <span>
                            <Trans>{nFormatter(stats.likes)} likes</Trans>
                        </span>
                    ) : null}
                </span>
            ) : null}
        </SocialEntityCardLink>
    );
});
