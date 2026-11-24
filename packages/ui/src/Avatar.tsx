'use client';

import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { cn } from '@dimensiondev/utils/cn';
import { matchDomainSuffix } from '@dimensiondev/utils/matchDomainSuffix';
import { optimizeCDNImageSize } from '@dimensiondev/utils/optimizeCDNImageSize';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { type ImgHTMLAttributes, memo, useMemo } from 'react';

// Inlined rather than imported from @dimensiondev/utils/resolveIsDarkMode: that
// module reads an enum at module scope, which crashes in apps/web unit tests
// that partially mock @dimensiondev/enums and transitively load this component.
const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

const DARK_FALLBACK_AVATAR = '/image/firefly-dark-avatar.png';
const LIGHT_FALLBACK_AVATAR = '/image/firefly-light-avatar.png';

function resolveImgurUrl(url: string) {
    const u = parseUrl(url);
    if (!u) return;

    if (u.protocol !== 'https:') return;
    if (u.host !== 'i.imgur.com') return;

    return `https://res.cloudinary.com/merkle-manufactory/image/fetch/c_fill,f_jpg,w_144/${encodeURIComponent(url)}`;
}

function resolveAvatarFallbackUrl(url: string, isDarkMode = false) {
    if (!url?.startsWith('https://cdn.stamp.fyi/avatar/eth:')) return;
    return isDarkMode ? DARK_FALLBACK_AVATAR : LIGHT_FALLBACK_AVATAR;
}

export interface AvatarProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width' | 'height'> {
    size: number;
    src?: string;
    fallbackUrl?: string;
}

export const Avatar = memo(function Avatar({
    src,
    size,
    className,
    fallbackUrl: propsFallbackUrl,
    ...rest
}: AvatarProps) {
    // OS colour scheme only — the app-level manual light/dark override is not
    // reachable from @dimensiondev/ui, so a viewer who forces a theme against
    // their OS may see the other-themed *fallback* avatar. Matches TraderAvatar.
    const isDarkMode = useMediaQuery(PREFERS_DARK_QUERY);
    const defaultFallbackUrl = isDarkMode ? DARK_FALLBACK_AVATAR : LIGHT_FALLBACK_AVATAR;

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
            className={cn('bg-secondary max-w-none rounded-full object-cover', className)}
            style={{
                height: size,
                width: size,
                ...rest.style,
            }}
            src={imageSrc}
            width={size}
            height={size}
            alt={rest.alt}
            onError={resource.onError}
            onLoad={(event) => {
                resource.onLoad();
                rest.onLoad?.(event);
            }}
        />
    );
});
