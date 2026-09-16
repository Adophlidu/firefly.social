'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import type { LinkProps } from 'next/link.js';
import { memo, type PropsWithChildren, useRef } from 'react';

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
    const tabRef = useRef<HTMLAnchorElement>(null);
    return (
        <Link
            className={classNames(
                'h-[43px] cursor-pointer border-b-4 px-3 text-center font-bold leading-[43px] active:bg-main/10 md:h-[60px] md:py-[18px] md:leading-6 md:hover:text-highlight',
                isActive ? 'border-highlight text-highlight' : 'border-transparent text-third',
                className,
            )}
            aria-current={isActive ? 'page' : undefined}
            ref={tabRef}
            {...rest}
            onClick={(e) => {
                // Reveal the clicked tab in the strip. Activation driven by data
                // (default-tab flips on mount/navigation) must not hijack the page scroll.
                tabRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
                if (eventId) TelemetryProvider.captureEventInSafe(eventId, {});
                rest.onClick?.(e);
            }}
        />
    );
});
