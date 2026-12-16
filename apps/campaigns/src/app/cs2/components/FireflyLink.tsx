'use client';

import { type AnchorHTMLAttributes, memo, type MouseEvent, useSyncExternalStore } from 'react';

import { campaign } from '#/app/cs2/campaign.js';

const subscribe = () => () => {};
const getServerOrigin = () => 'https://firefly.social';

interface FireflyLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'> {
    /** firefly.social path; null renders a non-interactive anchor. */
    path: string | null;
    /** Plain left clicks go through the bridge (native deeplink / host navigation) instead. */
    onOpen: () => void;
}

/**
 * A real link to a firefly.social page, so hover, copy and new-tab clicks work, while a plain
 * click still opens it through `openFireflyPage`.
 */
export const FireflyLink = memo(function FireflyLink({ path, onOpen, children, ...props }: FireflyLinkProps) {
    // The origin depends on the hostname, so the server snapshot keeps hydration stable.
    const origin = useSyncExternalStore(subscribe, campaign.getFireflyWebOrigin, getServerOrigin);

    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        if (!path) return;
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen();
    };

    return (
        <a {...props} href={path ? `${origin}${path}` : undefined} onClick={handleClick}>
            {children}
        </a>
    );
});
