'use client';

import { ColorInitial, type ColorInitialImageProps } from '@dimensiondev/ui/ColorInitial';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useCallback, useEffect, useState } from 'react';

import { Image } from '#/esm/Image.js';

interface SportTeamAvatarProps {
    logo?: string;
    name?: string;
    abbreviation?: string;
    color?: string;
    size?: number;
    className?: string;
}

function TeamAvatarLogoImage({ src, alt, className, onError }: ColorInitialImageProps) {
    return (
        <span className="relative block size-full">
            <Image
                unoptimized={false}
                quality={75}
                fill
                sizes="48px"
                src={src}
                alt={alt}
                className={className}
                onError={onError}
            />
        </span>
    );
}

export const SportTeamAvatar = memo<SportTeamAvatarProps>(function SportTeamAvatar({
    logo,
    name,
    abbreviation,
    color,
    size = 30,
    className,
}) {
    const [imageLoadFailed, setImageLoadFailed] = useState(!logo);
    const label = abbreviation || name || '?';
    const showPlaceholder = !logo || imageLoadFailed;

    useEffect(() => {
        setImageLoadFailed(!logo);
    }, [logo]);

    const handleError = useCallback(() => {
        setImageLoadFailed(true);
    }, []);

    return (
        <ColorInitial
            color={color}
            label={label}
            logo={showPlaceholder ? undefined : logo}
            uppercase
            ImageComponent={TeamAvatarLogoImage}
            onLogoError={handleError}
            className={cn('rounded-lg text-xs font-bold', className)}
            style={{ width: size, height: size }}
        />
    );
});
