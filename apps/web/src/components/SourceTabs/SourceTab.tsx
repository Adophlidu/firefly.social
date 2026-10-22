'use client';

import { UnderlineTab } from '@dimensiondev/ui/UnderlineTabs';
import type { LinkProps } from 'next/link.js';
import { memo, type MouseEvent, type PropsWithChildren, useRef } from 'react';

import { Link } from '#/components/Link.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import type { EventId } from '#/providers/types/Telemetry.js';

interface SourceTabProps extends PropsWithChildren<LinkProps> {
    isActive: boolean;
    telemetryEventId?: EventId;
    className?: string;
}

export const SourceTab = memo(function SourceTab({
    className,
    isActive,
    telemetryEventId: eventId,
    ...rest
}: SourceTabProps) {
    const tabRef = useRef<HTMLElement>(null);

    return (
        <UnderlineTab
            component={Link}
            active={isActive}
            className={className}
            ref={tabRef}
            {...rest}
            onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                // Reveal the clicked tab in the strip. Activation driven by data
                // (default-tab flips on mount/navigation) must not hijack the page scroll.
                tabRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
                if (eventId) TelemetryProvider.captureEventInSafe(eventId, {});
                rest.onClick?.(e);
            }}
        />
    );
});
