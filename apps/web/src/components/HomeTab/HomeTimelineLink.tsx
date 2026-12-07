'use client';

import type { MouseEvent } from 'react';

import { beginTimelineSwitch } from '#/components/HomeTab/HomeTimelineScroll.js';
import { IntentPrefetchLink, NoPrefetchLink } from '#/components/HomeTab/IntentPrefetchLink.js';

type LinkProps = React.ComponentProps<typeof IntentPrefetchLink>;

/** A modified click opens the link elsewhere and leaves this page as it is. */
export function isPlainClick(event: MouseEvent) {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/**
 * Links between home timelines navigate with `scroll={false}`: `HomeTimelineScroll` sets the window
 * scroll, so a timeline the user returns to is where they left it. Only a click that navigates this
 * page counts; a prevented click (the active tab) or a modified one (new tab) does not.
 */
function switchTimelineOnClick(onClick: LinkProps['onClick']) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (event.defaultPrevented || !isPlainClick(event)) return;
        beginTimelineSwitch(new URL(event.currentTarget.href).pathname);
    };
}

/** A tab or pill of the For you timelines. */
export function DiscoverTimelineLink({ onClick, ...props }: LinkProps) {
    return <IntentPrefetchLink {...props} scroll={false} onClick={switchTimelineOnClick(onClick)} />;
}

/** A tab or pill of the Following timelines. */
export function FollowingTimelineLink({ onClick, ...props }: LinkProps) {
    return <NoPrefetchLink {...props} scroll={false} onClick={switchTimelineOnClick(onClick)} />;
}
