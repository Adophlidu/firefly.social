'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, useState } from 'react';

interface ContactAvatarProps {
    name: string;
    initials: string;
    avatarClassName?: string;
    avatarUrl?: string;
    isOnline?: boolean;
    size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASS_NAMES = {
    sm: 'size-9 text-caption',
    md: 'size-12 text-sm',
    lg: 'size-14 text-base',
    xl: 'size-20 text-lg',
} as const;

export const ContactAvatar = memo(function ContactAvatar({
    name,
    initials,
    avatarClassName = 'bg-lightBg text-main',
    avatarUrl,
    isOnline = false,
    size = 'md',
}: ContactAvatarProps) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl;

    return (
        <span className="relative inline-flex shrink-0" aria-label={name}>
            <span
                className={cn(
                    'border-line grid place-items-center overflow-hidden rounded-full border font-bold',
                    SIZE_CLASS_NAMES[size],
                    avatarClassName,
                )}
            >
                {showImage ? (
                    <>
                        {/* Orb avatars can use user-defined hosts that are not compatible with Next Image's allowlist. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={avatarUrl}
                            alt=""
                            className="size-full object-cover"
                            onError={() => setFailedUrl(avatarUrl ?? null)}
                        />
                    </>
                ) : (
                    initials
                )}
            </span>
            {isOnline ? (
                <span className="border-primaryBottom absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 bg-[#42C776]" />
            ) : null}
        </span>
    );
});
