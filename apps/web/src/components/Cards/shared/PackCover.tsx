'use client';

import { getPackBackgroundImageUrl } from '@dimensiondev/renaiss/getPackBackgroundImageUrl';
import { getPackImageCandidates } from '@dimensiondev/renaiss/getPackRenderUrl';
import { isAnimatedImageUrl } from '@dimensiondev/renaiss/isVideoUrl';
import type { CardPack } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useState } from 'react';

import { CardMediaVideo } from '#/components/Cards/shared/CardMediaVideo.js';
import { Image } from '#/esm/Image.js';

interface PackCoverProps {
    pack: CardPack;
    /** The caller sets the size and the rounding. */
    className?: string;
    sizes?: string;
}

/**
 * The pack cover as on renaiss.xyz: the pack image floating over the machine room background. The
 * image candidates are tried in order; when none loads the gacha machine media is shown instead.
 */
export const PackCover = memo(function PackCover({ pack, className, sizes = '200px' }: PackCoverProps) {
    const [failed, setFailed] = useState<readonly string[]>([]);
    const renderUrl = getPackImageCandidates(pack).find((url) => !failed.includes(url));

    if (!renderUrl) {
        return (
            <CardMediaVideo
                src={pack.gachaMachineVideoUrl ?? pack.packBannerVideoUrl}
                poster={pack.packBannerVideoUrl}
                label={pack.name}
                className={className}
            />
        );
    }

    const background = getPackBackgroundImageUrl(pack);

    return (
        <div className={cn('relative overflow-hidden bg-[#14171A]', className)}>
            {background ? (
                <Image
                    src={background}
                    alt=""
                    fill
                    sizes={sizes}
                    draggable={false}
                    className="object-cover"
                    unoptimized={isAnimatedImageUrl(background)}
                />
            ) : null}
            <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative size-[85%]">
                    <Image
                        src={renderUrl}
                        alt={pack.name}
                        fill
                        sizes={sizes}
                        draggable={false}
                        className="object-contain"
                        unoptimized={isAnimatedImageUrl(renderUrl)}
                        key={renderUrl}
                        onError={() => setFailed((list) => (list.includes(renderUrl) ? list : [...list, renderUrl]))}
                    />
                </div>
            </div>
        </div>
    );
});
