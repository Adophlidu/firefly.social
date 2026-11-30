'use client';

import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { parseEmbedPlayerIframe } from '@dimensiondev/ui/Player';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { isSameUrl } from '@dimensiondev/utils/isSameUrl';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { type IframeHTMLAttributes, memo, useMemo } from 'react';

import { Link } from '#/components/Link.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useClassifyPostLinks } from '#/hooks/useClassifyPostLink.js';

interface MediaLinkTileProps {
    url: string;
    /** The URLs PostLinks classifies, so this reads the same cached query. */
    queryUrls: string[];
}

/** A video-player link laid out as one tile of the post's media grid or row. */
export const MediaLinkTile = memo<MediaLinkTileProps>(function MediaLinkTile({ url, queryUrls }) {
    const { data, isLoading } = useClassifyPostLinks(queryUrls);
    const html = data?.find((x) => isSameUrl(x.url, url))?.result.html;
    const iframe = useMemo(() => (html ? parseEmbedPlayerIframe(html) : null), [html]);

    if (isLoading) return <Skeleton className="size-full rounded-lg" />;

    if (iframe) {
        return (
            <iframe
                src={iframe.src}
                allow={iframe.allow}
                allowFullScreen={iframe.allowFullScreen}
                referrerPolicy={iframe.referrerPolicy as IframeHTMLAttributes<HTMLIFrameElement>['referrerPolicy']}
                className="size-full rounded-lg border-0 bg-black"
                title="Embedded media player"
            />
        );
    }

    // No player came back: keep the link reachable in the tile it already holds.
    return (
        <Link
            href={url}
            target="_blank"
            rel="noreferrer noopener"
            onClick={stopPropagation}
            className="flex size-full flex-col items-center justify-center gap-1 rounded-lg bg-secondaryMain px-2 text-medium text-secondary"
        >
            <ExternalLinkIcon width={20} height={20} />
            <span className="max-w-full truncate">{parseUrl(url)?.hostname ?? url}</span>
        </Link>
    );
});
