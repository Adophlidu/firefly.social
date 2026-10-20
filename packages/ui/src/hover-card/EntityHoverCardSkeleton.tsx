import { memo } from 'react';

import { HOVER_CARD_SHELL_CLASS } from '#/hover-card/HoverCardParts.js';

// Mirrors the ProfileHoverCard / ChannelHoverCard rows (avatar + name/handle, 2-line bio, stats, button) so nothing shifts on load.
// Pulse the placeholders only; pulsing the shell would fade the card background.
export const EntityHoverCardSkeleton = memo(function EntityHoverCardSkeleton() {
    return (
        <div className={HOVER_CARD_SHELL_CLASS}>
            <div className="flex animate-pulse flex-col gap-3">
                <div className="flex items-center gap-3">
                    <div className="bg-third size-14 shrink-0 rounded-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex h-6 items-center">
                            <div className="bg-third h-4 w-32 rounded" />
                        </div>
                        <div className="flex h-5 items-center">
                            <div className="bg-third h-3.5 w-24 rounded" />
                        </div>
                    </div>
                </div>
                <div className="flex flex-col">
                    <div className="flex h-5 items-center">
                        <div className="bg-third h-3.5 w-full rounded" />
                    </div>
                    <div className="flex h-5 items-center">
                        <div className="bg-third h-3.5 w-2/3 rounded" />
                    </div>
                </div>
                <div className="flex h-5 items-center">
                    <div className="bg-third h-3.5 w-40 rounded" />
                </div>
                <div className="bg-third h-9 w-full rounded-lg" />
            </div>
        </div>
    );
});
