'use client';

import { useState } from 'react';

import { Link } from '#/components/Link.js';

type LinkProps = React.ComponentProps<typeof Link>;

/** Prefetches a public Partial route only after the user shows navigation intent. */
export function IntentPrefetchLink({ onFocus, onMouseEnter, onTouchStart, ...props }: LinkProps) {
    const [prefetchedHref, setPrefetchedHref] = useState<LinkProps['href'] | null>(null);

    // `prefetch={true}` asks Next for the complete Partial route. Calling
    // `router.prefetch()` without a kind only warms its shared shell and skips the
    // partial leaf, which would leave the feed Seed cold despite user intent.
    const prefetch = () => setPrefetchedHref(props.href);

    return (
        <Link
            {...props}
            prefetch={prefetchedHref === props.href}
            onFocus={(event) => {
                onFocus?.(event);
                prefetch();
            }}
            onMouseEnter={(event) => {
                onMouseEnter?.(event);
                prefetch();
            }}
            onTouchStart={(event) => {
                onTouchStart?.(event);
                prefetch();
            }}
        />
    );
}

/** Following feeds stay client-personalized and must not trigger public runtime prefetch. */
export function NoPrefetchLink(props: LinkProps) {
    return <Link {...props} prefetch={false} />;
}
