'use client';

import { ENABLED_SCHEDULE_POST_SOURCES } from '@dimensiondev/constants/computed';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { type HTMLProps, useCallback } from 'react';

import { SchedulePostSettings } from '#/components/Compose/SchedulePostSettings.js';
import { closeDraggablePopover, openDraggablePopover } from '#/controllers/openDraggablePopover.js';
import { openSchedulePostModal } from '#/controllers/openSchedulePostModal.js';
import { resolveSourcesName } from '#/helpers/resolveSourceName.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { captureSchedulePostClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { useComposeScheduleStateStore } from '#/store/useComposeScheduleStore.js';

interface SchedulePostEntryButtonProps extends HTMLProps<HTMLDivElement> {
    showText?: boolean;
    disabled?: boolean;
}

export function SchedulePostEntryButton({ className, showText, disabled = false, ref }: SchedulePostEntryButtonProps) {
    const isMedium = useIsMedium();
    const { availableSources } = useCompositePost();
    const { scheduleTime } = useComposeScheduleStateStore();

    const invalidSources = availableSources.filter((x) => !ENABLED_SCHEDULE_POST_SOURCES.includes(x));
    const scheduleDisabled = disabled || !!invalidSources.length || !availableSources.length;

    const handleClick = useCallback(() => {
        if (scheduleDisabled) return;

        const action = scheduleTime ? 'update' : 'create';

        if (isMedium) {
            openSchedulePostModal({
                action,
            });
        } else {
            openDraggablePopover({
                content: <SchedulePostSettings action={action} onClose={() => closeDraggablePopover()} />,
                enableOverflow: false,
            });
        }
        captureSchedulePostClickEvent();
    }, [scheduleTime, isMedium, scheduleDisabled]);

    if (envs.external.NEXT_PUBLIC_SCHEDULE_POST !== STATUS.Enabled) return null;

    const tooltip = !scheduleDisabled ? (
        <Trans>Schedule Post</Trans>
    ) : (
        <Trans>
            Scheduled posts are only available on {resolveSourcesName(ENABLED_SCHEDULE_POST_SOURCES, undefined, true)}
        </Trans>
    );

    if (!showText) {
        // -m-1.5: the toolbar lays out 20px glyphs, so the md box must not add to the row.
        return (
            <IconButton
                icon={CalendarIcon}
                label={t`Schedule Post`}
                size="md"
                tooltip={tooltip}
                aria-disabled={scheduleDisabled}
                className={cn('-m-1.5 text-second', scheduleDisabled ? 'cursor-not-allowed opacity-50' : '', className)}
                onClick={handleClick}
            />
        );
    }

    return (
        <Tooltip placement="top" content={tooltip}>
            <div
                className={cn(
                    'mb-3 flex items-center gap-2.5 text-small text-second',
                    scheduleDisabled ? 'cursor-not-allowed opacity-50' : '',
                )}
                onClick={handleClick}
                ref={ref}
            >
                <CalendarIcon className={cn('size-6 cursor-pointer', className)} />
                <span>
                    <Trans>
                        Will send on{' '}
                        <span>
                            {dayjs(scheduleTime).format('ddd, MMM DD, YYYY')} at{' '}
                            <span>{dayjs(scheduleTime).format('hh:mm A')}</span>
                        </span>
                    </Trans>
                </span>
            </div>
        </Tooltip>
    );
}
