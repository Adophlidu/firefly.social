'use client';

import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { TimerIcon } from '@dimensiondev/icons/TimerIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { DatePicker } from '@dimensiondev/ui/DatePicker';
import { TimePicker } from '@dimensiondev/ui/TimePicker';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { noop } from 'lodash-es';
import { memo, useRef, useState } from 'react';

import { queryClient } from '#/configs/queryClient.js';
import { CreateScheduleError, SessionExpiredError } from '#/constants/error.js';
import { EVENT_FIREFLY_SESSION_EXPIRED } from '#/constants/event.js';
import { checkScheduleTime } from '#/helpers/checkScheduleTime.js';
import { dispatchCustomEvent } from '#/helpers/dispatchCustomEvents.js';
import { enqueueMessageFromError, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { getProfileState } from '#/helpers/getProfileState.js';
import { updateScheduledPost } from '#/providers/firefly/post/updateScheduledPost.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { captureComposeSchedulePostEvent } from '#/providers/telemetry/captureComposeEvent.js';
import type { ScheduleTask } from '#/providers/types/Firefly.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { ensureSchedulePostPassword } from '#/services/ensureSchedulePostPassword.js';
import { useComposeScheduleStateStore } from '#/store/useComposeScheduleStore.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

interface SchedulePostSettingsProps {
    task?: ScheduleTask;
    action: 'create' | 'update';
    onClose: () => void;
}

export const SchedulePostSettings = memo<SchedulePostSettingsProps>(function SchedulePostSetting({
    task,
    action,
    onClose,
}) {
    // Below md this renders in a bottom sheet, where buttons use the 48px `lg` size.
    const buttonSize = useIsMedium() ? 'md' : 'lg';
    const [datePickerOpen, setDatePickerOpen] = useState(false);
    const [timePickerOpen, setTimePickerOpen] = useState(false);
    const datePickerRef = useRef<HTMLDivElement>(null);
    const timePickerRef = useRef<HTMLDivElement>(null);

    useOnClickOutside(datePickerRef, () => setDatePickerOpen(false));
    useOnClickOutside(timePickerRef, () => setTimePickerOpen(false));

    const { disableSource } = useComposeStateStore();
    const { updateScheduleTime, clearScheduleTime, scheduleTime } = useComposeScheduleStateStore();
    const { currentProfile: currentLensProfile } = useLensProfileStore();

    const [value, setValue] = useState(task ? dayjs(task.schedule_at).toDate() : (scheduleTime ?? new Date()));

    const [{ loading }, handleSet] = useAsyncFn(async () => {
        try {
            if (dayjs(value).isBefore(new Date(), 'minute')) {
                enqueueWarningMessage(<Trans>The scheduled time has passed. Please reset.</Trans>);
                return;
            }

            // update schedule post need to verify password and upload metrics
            if (action === 'update') {
                const password = await ensureSchedulePostPassword();
                if (!password) return;
            }

            if (task) {
                checkScheduleTime(value);
                const result = await updateScheduledPost(task.task_uuid, value);
                if (!result) return;
                queryClient.refetchQueries({
                    queryKey: ['schedule-tasks', fireflySessionHolder.session?.profileId],
                });
                captureComposeSchedulePostEvent(EventId.COMPOSE_SCHEDULED_POST_UPDATE_SUCCESS, null, {
                    scheduleId: task.task_uuid,
                });
            } else {
                updateScheduleTime(value);
            }

            onClose();
        } catch (error) {
            if (error instanceof SessionExpiredError && error.source === Source.Lens && currentLensProfile) {
                const state = getProfileState(Source.Lens);
                dispatchCustomEvent(EVENT_FIREFLY_SESSION_EXPIRED, {
                    account: {
                        profile: currentLensProfile,
                        session: state.currentProfileSession as LensSession,
                    },
                });
                disableSource(Source.Lens);
                enqueueWarningMessage(<Trans>This Lens account has expired, please log in again.</Trans>);
                return;
            }

            if (error instanceof CreateScheduleError) {
                enqueueWarningMessage(error.message);
            } else {
                enqueueMessageFromError(error, <Trans>Failed to set schedule time.</Trans>);
            }
            throw error;
        }
    }, [value, task, currentLensProfile, onClose, updateScheduleTime, disableSource]);

    return (
        <div className="flex-col px-4 py-2 pb-6 text-main max-md:px-0 max-md:pb-2">
            <div className="text-center text-medium leading-[18px]">
                <Trans>The scheduled time to send this post can be set up to 7 days in advance.</Trans>
            </div>
            <div className="flex gap-2 pt-3 md:gap-4">
                <div ref={datePickerRef} className="flex w-full flex-1 items-center justify-center">
                    <button
                        type="button"
                        aria-expanded={datePickerOpen}
                        className="flex w-full cursor-pointer gap-3 rounded-2xl bg-bg px-4 py-3 text-main outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                        onClick={() => setDatePickerOpen(!datePickerOpen)}
                    >
                        <CalendarIcon width={24} height={24} />
                        <span className="max-md:text-sm">{dayjs(value).format('MMM D')}</span>
                    </button>
                    <DatePicker
                        className="max-md:top-[-120px]"
                        open={datePickerOpen}
                        onToggle={setDatePickerOpen}
                        date={value}
                        onChange={(date) => {
                            const result = new Date(value);
                            result.setMonth(date.getMonth());
                            result.setDate(date.getDate());
                            setValue(result);
                        }}
                        onMonthChange={noop}
                        allowedDates={Array.from({ length: 8 }, (_, i) =>
                            dayjs().add(i, 'day').toDate().toLocaleDateString(),
                        )}
                    />
                </div>

                <div ref={timePickerRef} className="flex w-full flex-1 items-center justify-center">
                    <button
                        type="button"
                        aria-expanded={timePickerOpen}
                        className="flex w-full cursor-pointer gap-3 rounded-2xl bg-bg px-4 py-3 text-main outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                        onClick={() => setTimePickerOpen(!timePickerOpen)}
                    >
                        <TimerIcon width={24} height={24} />
                        <span className="max-md:text-sm">{dayjs(value).format('hh:mm A')}</span>
                    </button>
                    <TimePicker open={timePickerOpen} onToggle={setTimePickerOpen} value={value} onChange={setValue} />
                </div>
            </div>

            <div className="flex gap-[6px] pt-3 max-md:flex-col">
                {action === 'create' ? (
                    <ActionButton size={buttonSize} loading={loading} onClick={handleSet}>
                        <Trans>Set</Trans>
                    </ActionButton>
                ) : (
                    <>
                        {!task && action === 'update' ? (
                            <ActionButton
                                size={buttonSize}
                                variant="secondary"
                                onClick={() => {
                                    clearScheduleTime();
                                    onClose();
                                }}
                            >
                                <Trans>Clear</Trans>
                            </ActionButton>
                        ) : null}
                        <ActionButton
                            size={buttonSize}
                            loading={loading}
                            onClick={handleSet}
                            disabled={task?.schedule_at ? dayjs(task.schedule_at).isSame(value) : false}
                        >
                            <Trans>Update</Trans>
                        </ActionButton>
                    </>
                )}
            </div>
        </div>
    );
});
