'use client';

import NextLink from 'next/link.js';
import { type ComponentProps, forwardRef, useState } from 'react';

import { useIsFeedLink } from '#/contexts/FeedLinkPrefetchContext.js';

const NextLinkComponent = NextLink as unknown as typeof NextLink.default;

type LinkProps = ComponentProps<typeof NextLinkComponent>;

/**
 * next/link. Inside a feed, a link without an explicit `prefetch` waits for a hover,
 * focus or touch before prefetching (the pattern from Next's linking guide).
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
    { prefetch, onMouseEnter, onFocus, onTouchStart, ...rest },
    ref,
) {
    const intentOnly = useIsFeedLink() && prefetch === undefined;
    const [intent, setIntent] = useState(false);

    if (!intentOnly) {
        return (
            <NextLinkComponent
                ref={ref}
                prefetch={prefetch}
                onMouseEnter={onMouseEnter}
                onFocus={onFocus}
                onTouchStart={onTouchStart}
                {...rest}
            />
        );
    }

    return (
        <NextLinkComponent
            ref={ref}
            prefetch={intent ? null : false}
            onMouseEnter={(event) => {
                setIntent(true);
                onMouseEnter?.(event);
            }}
            onFocus={(event) => {
                setIntent(true);
                onFocus?.(event);
            }}
            onTouchStart={(event) => {
                setIntent(true);
                onTouchStart?.(event);
            }}
            {...rest}
        />
    );
});
