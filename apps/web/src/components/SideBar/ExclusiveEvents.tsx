'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useHover } from '@dimensiondev/hooks/useHover';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { EventGiftIcon } from '@dimensiondev/ui/EventGiftIcon';
import { Trans } from '@lingui/react/macro';
import { memo, useRef } from 'react';

import { Link } from '#/components/Link.js';

interface ExclusiveEventsProps {
    isSelected: boolean;
    collapsed: boolean;
}

export const ExclusiveEvents = memo<ExclusiveEventsProps>(function ExclusiveEvents({ isSelected, collapsed }) {
    const linkRef = useRef<HTMLAnchorElement>(null!);
    const isHovering = useHover(linkRef);

    return (
        <BaseMenuItem
            ref={linkRef}
            href={PageRoute.Events}
            isSelected={isSelected}
            collapsed={collapsed}
            menuName={<Trans>Exclusive Events</Trans>}
            icon={<EventGiftIcon className="size-6 md:size-5" playing={isHovering || isSelected} />}
            LinkComponent={Link}
            prefetch={false}
        />
    );
});
