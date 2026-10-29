'use client';

import { SORTED_ENGAGEMENT_TAB_TYPE } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { EngagementType } from '@dimensiondev/enums';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { Trans } from '@lingui/react/macro';
import { type PropsWithChildren, useMemo } from 'react';

import { DetailHeader } from '#/components/DetailHeader.js';
import { Link } from '#/components/Link.js';
import { resolveEngagementUrl } from '#/helpers/resolveEngagementUrl.js';

export function EngagementLayout({
    id,
    type: engagementType,
    source,
    children,
}: PropsWithChildren<{
    id: string;
    type: EngagementType;
    source: SocialSource;
}>) {
    const tabs = useMemo(
        () =>
            [
                {
                    value: EngagementType.Mirrors,
                    title: <Trans>Reposts</Trans>,
                    link: resolveEngagementUrl(id, source, EngagementType.Mirrors),
                },
                {
                    value: EngagementType.Recasts,
                    title: <Trans>Recasts</Trans>,
                    link: resolveEngagementUrl(id, source, EngagementType.Recasts),
                },
                {
                    value: EngagementType.Quotes,
                    title: <Trans>Quotes</Trans>,
                    link: resolveEngagementUrl(id, source, EngagementType.Quotes),
                },
                {
                    value: EngagementType.Likes,
                    title: <Trans>Likes</Trans>,
                    link: resolveEngagementUrl(id, source, EngagementType.Likes),
                },
            ].filter((x) => SORTED_ENGAGEMENT_TAB_TYPE[source].includes(x.value)),
        [source, id],
    );
    return (
        <>
            <DetailHeader title={<Trans>Post engagements</Trans>} bordered={false} />
            <UnderlineTabs sticky={false} size="md">
                {tabs.map((tab) => (
                    <UnderlineTab
                        component={Link}
                        replace
                        key={tab.link}
                        href={tab.link}
                        active={tab.value === engagementType}
                    >
                        {tab.title}
                    </UnderlineTab>
                ))}
            </UnderlineTabs>
            {children}
        </>
    );
}
