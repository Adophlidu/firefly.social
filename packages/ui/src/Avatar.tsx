'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { cn } from '@dimensiondev/utils/cn';
import { matchDomainSuffix } from '@dimensiondev/utils/matchDomainSuffix';
import { optimizeCDNImageSize } from '@dimensiondev/utils/optimizeCDNImageSize';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { type ImgHTMLAttributes, memo, useMemo } from 'react';

import { buildSeededAvatarFallback, FALLBACK_AVATAR_DARK, FALLBACK_AVATAR_LIGHT } from '#/fallbackImages.js';
import { useDocumentDarkMode } from '#/useDocumentDarkMode.js';

function resolveImgurUrl(url: string) {
    const u = parseUrl(url);
    if (!u) return;

    if (u.protocol !== 'https:') return;
    if (u.host !== 'i.imgur.com') return;

    return `https://res.cloudinary.com/merkle-manufactory/image/fetch/c_fill,f_jpg,w_144/${encodeURIComponent(url)}`;
}

function resolveAvatarFallbackUrl(url: string, isDarkMode = false) {
    if (!url?.startsWith('https://cdn.stamp.fyi/avatar/eth:')) return;
    return isDarkMode ? FALLBACK_AVATAR_DARK : FALLBACK_AVATAR_LIGHT;
}

export interface AvatarProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width' | 'height'> {
    size: number;
    src?: string;
    fallbackUrl?: string;
    /** Tints the default avatar by this string (e.g. an address), for lists where many avatars are missing. */
    fallbackSeed?: string;
}

export const Avatar = memo(function Avatar({
    src,
    size,
    className,
    fallbackUrl: propsFallbackUrl,
    fallbackSeed,
    ...rest
}: AvatarProps) {
    const isDarkMode = useDocumentDarkMode();
    const defaultFallbackUrl = fallbackSeed
        ? buildSeededAvatarFallback(fallbackSeed)
        : isDarkMode
          ? FALLBACK_AVATAR_DARK
          : FALLBACK_AVATAR_LIGHT;

    const url = [resolveAvatarFallbackUrl, resolveImgurUrl].reduce((acc, fn) => (acc ? fn(acc, isDarkMode) : acc), src);

    const fallbackUrl = propsFallbackUrl ?? defaultFallbackUrl;

    const isNormalUrl =
        !!src &&
        !src.startsWith('data:image/') &&
        !matchDomainSuffix(src, 'warpcast.com') &&
        !matchDomainSuffix(src, 'farcaster.xyz');

    const preferredSrc = (isNormalUrl ? url : src) || src || fallbackUrl;
    // Order: optimized preferred src -> preferred src -> optimized fallback -> fallback
    const fallbacks = useMemo(() => {
        const urls = [];

        const optimized = optimizeCDNImageSize(preferredSrc, size, size);
        if (optimized !== preferredSrc) urls.push(optimized);
        urls.push(preferredSrc);

        if (!urls.includes(fallbackUrl)) {
            const optimized = optimizeCDNImageSize(fallbackUrl, size, size);
            if (optimized !== fallbackUrl) urls.push(optimized);
            urls.push(fallbackUrl);
        }
        return urls;
    }, [fallbackUrl, preferredSrc, size]);

    const resource = useResourceFallback(fallbacks);
    const imageSrc = resource.src;
    // A src that already loaded once is decoded in the same frame, so a remount (e.g. a page
    // switch) does not flash the empty circle. Matters most for async-decoded AVIF.
    const isLoaded = !!imageSrc && !resource.loading;

    // Nothing ever loaded (every candidate failed). Keep the slot's size without
    // a network request: a CSS circle placeholder. In practice the success cache
    // means `imageSrc` is the cached default avatar in nearly all cases.
    if (!imageSrc) {
        return (
            <span
                style={{ height: size, width: size }}
                className={cn('bg-secondary max-w-none rounded-full', className)}
            />
        );
    }

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            {...rest}
            loading={isLoaded ? 'eager' : 'lazy'}
            decoding={isLoaded ? 'sync' : 'async'}
            // Placeholder fill only; behind a loaded image it bleeds through the rounded edge.
            className={cn('max-w-none rounded-full object-cover', { 'bg-secondary': !isLoaded }, className)}
            style={{
                height: size,
                width: size,
                ...rest.style,
            }}
            src={imageSrc}
            width={size}
            height={size}
            // Most avatars sit next to the name they show; callers pass alt when the image stands alone (WCAG 1.1.1).
            alt={rest.alt ?? ''}
            onError={resource.onError}
            onLoad={(event) => {
                resource.onLoad();
                rest.onLoad?.(event);
            }}
        />
    );
});
