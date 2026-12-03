import { AttachmentType, Source } from '@dimensiondev/enums';
import { PlayIcon } from '@dimensiondev/icons/PlayIcon';
import { cn } from '@dimensiondev/utils/cn';
import { computeSize } from '@dimensiondev/utils/computeSize';
import { optimizeCDNImageSize } from '@dimensiondev/utils/optimizeCDNImageSize';
import { memo } from 'react';

import { Image } from '#/components/Image.js';
import { VideoPoster } from '#/components/Posts/VideoPoster.js';
import { dynamic } from '#/esm/dynamic.js';
import type { Attachment } from '#/providers/types/SocialMedia.js';

const HlsPlayer = dynamic(() => import('@dimensiondev/ui/HlsPlayer').then((m) => m.HlsPlayer), { ssr: false });

/** Floor for standalone players; matches the mixed-media carousel tile width. */
const MIN_VIDEO_WIDTH = 230;

interface VideoAssetProps {
    asset: Attachment;
    source: Source;
    autoPlay?: boolean;
    videoClassName?: string;
    minimal?: boolean;
}

export const VideoAsset = memo<VideoAssetProps>(function VideoAsset({
    asset,
    minimal,
    source,
    autoPlay,
    videoClassName,
}) {
    const isGif = asset.type === AttachmentType.AnimatedGif;
    const { width, height } = asset;
    const [computedWidth] = computeSize(width || 1000, height || 1000, {
        minWidth: MIN_VIDEO_WIDTH,
        minHeight: 50,
        maxWidth: 550,
        maxHeight: 450,
    });
    // computeSize can shrink below minWidth after the height clamp (tall portrait); enforce the floor.
    const renderWidth = Math.max(computedWidth, MIN_VIDEO_WIDTH);

    return minimal ? (
        <div className="relative size-full">
            <div className="absolute inset-0 m-auto box-border flex size-6 shrink-0 items-center justify-center rounded-xl bg-white/80 text-lightTextMain">
                <PlayIcon variant="filled" width={16} height={16} />
            </div>
            {asset.coverUri ? (
                <Image
                    width={120}
                    height={120}
                    className="size-full rounded-xl object-cover"
                    src={asset.coverUri}
                    alt=""
                />
            ) : source === Source.Farcaster ? (
                <VideoPoster src={asset.uri} />
            ) : null}
        </div>
    ) : (
        <div
            className="max-w-full overflow-hidden rounded-lg"
            style={
                width && height
                    ? {
                          width: renderWidth,
                          aspectRatio: `${width}/${height}`,
                      }
                    : { width: '100%' }
            }
        >
            <HlsPlayer
                className={cn('size-full rounded-lg object-cover', videoClassName)}
                autoPlay={autoPlay || isGif}
                enableViewportAutoPlay={!isGif}
                src={asset.uri}
                mode={isGif ? 'gif' : 'video'}
                poster={asset.coverUri ? optimizeCDNImageSize(asset.coverUri, renderWidth) : undefined}
            />
        </div>
    );
});
