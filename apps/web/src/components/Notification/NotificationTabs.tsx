'use client';

import type { NotificationSource } from '@dimensiondev/enums';

import { SourceTabs } from '#/components/SourceTabs/index.js';
import { SourceTab } from '#/components/SourceTabs/SourceTab.js';
import { queryClient } from '#/configs/queryClient.js';
import { resolveNotificationUrl } from '#/helpers/resolveNotificationUrl.js';
import { resolveNotificationSourceName } from '#/helpers/resolveSourceName.js';
import { useNotificationSources } from '#/hooks/useNotificationSources.js';
import { captureNotificationTabClick } from '#/providers/telemetry/captureNotificationTabEvent.js';

interface NotificationTabsProps {
    source: NotificationSource;
}

export function NotificationTabs({ source }: NotificationTabsProps) {
    const sources = useNotificationSources();

    return (
        <SourceTabs className="!static !z-auto min-w-0 flex-1">
            {sources.map((s) => (
                <SourceTab
                    key={s}
                    href={resolveNotificationUrl(s)}
                    isActive={s === source}
                    className="whitespace-nowrap !px-2 text-base md:!h-[45px] md:!px-4 md:!py-2.5"
                    onClick={() => {
                        captureNotificationTabClick(s);
                        if (s !== source) return;

                        queryClient.refetchQueries({ queryKey: ['notifications', s] });
                        queryClient.invalidateQueries({ queryKey: ['notification', s] });
                    }}
                >
                    {resolveNotificationSourceName(s)}
                </SourceTab>
            ))}
        </SourceTabs>
    );
}
