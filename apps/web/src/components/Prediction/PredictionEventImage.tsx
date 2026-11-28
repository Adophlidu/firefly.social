'use client';

import type { PredictionPlatform } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { Image, type ImageProps } from '#/components/Image.js';

interface PredictionEventImageProps extends ImageProps {
    platform: PredictionPlatform;
    width: number;
    height: number;
}

export const PredictionEventImage = memo<PredictionEventImageProps>(function PredictionEventImage({
    platform: _platform,
    className,
    width,
    height,
    ...rest
}) {
    return (
        <div
            className={cn('relative overflow-hidden rounded-lg', className)}
            style={{
                width,
                height,
            }}
        >
            <Image
                unoptimized={false}
                {...rest}
                fill
                quality={75}
                className="object-cover"
                fallback="square"
                sizes="(max-width: 768px) 15vw, (max-width: 1400px) 10vw, 90px"
            />
        </div>
    );
});
