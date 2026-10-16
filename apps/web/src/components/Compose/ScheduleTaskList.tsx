'use client';

import { ScheduleTaskStatus, ScrollListKey } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { VirtualList } from '@dimensiondev/ui/VirtualList';
import { classNames } from '@dimensiondev/utils/classNames';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import dayjs from 'dayjs';
import { first, uniq } from 'lodash-es';
import { memo, useCallback } from 'react';

import { useSetEditorContent } from '#/components/Compose/hooks/useSetEditorContent.js';
import { SchedulePostSettings } from '#/components/Compose/SchedulePostSettings.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { VirtualListFooter } from '#/components/VirtualList/VirtualListFooter.js';
import { queryClient } from '#/configs/queryClient.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { closeDraggablePopover, openDraggablePopover } from '#/controllers/openDraggablePopover.js';
import { openSchedulePostModal } from '#/controllers/openSchedulePostModal.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { deleteScheduledPost } from '#/providers/firefly/post/deleteScheduledPost.js';
import { getScheduledPosts } from '#/providers/firefly/post/getScheduledPosts.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { captureComposeSchedulePostEvent } from '#/providers/telemetry/captureComposeEvent.js';
import { PostMediaType, type ScheduleTask } from '#/providers/types/Firefly.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import { usePreferencesState } from '#/store/usePreferenceStore.js';

const ScheduleTaskItem = memo(function ScheduleTaskItem({ task }: { task: ScheduleTask }) {
    const { updateIsFailedSchedulePost, updateSources, updateChars } = useComposeStateStore();
    const setEditorContent = useSetEditorContent();
    const { history } = useRouter();
    const profilesAll = useCurrentProfilesAll();
    const isFailed = task.relation.some((x) => x.status === ScheduleTaskStatus.Failed);

    const isMedium = useIsMedium();

    const content = first(task.relation)?.content;
    const createdAt = first(task.relation)?.updated_at;
    const mediaTypes = first(task.relation)
        ?.media_type?.map((x) => {
            if (x === PostMediaType.Text) return;
            return `[${x}]`;
        })
        .filter(Boolean)
        .join('');

    const [{ loading: removeLoading }, handleRemove] = useAsyncFn(async () => {
        try {
            if (!task.task_uuid) return;

            const confirmed = await openAndWaitForCloseConfirmModal({
                title: <Trans>Delete</Trans>,
                content: (
                    <div className="text-fourMain">
                        <Trans>This can’t be undone, and the scheduled send will be cancelled.</Trans>
                    </div>
                ),
                confirmButtonText: <Trans>Confirm</Trans>,
                enableCancelButton: true,
            });
            if (!confirmed) return;

            const result = await deleteScheduledPost(task.task_uuid);
            if (!result) return;

            queryClient.refetchQueries({
                queryKey: ['schedule-tasks', fireflySessionHolder.session?.profileId],
            });

            captureComposeSchedulePostEvent(EventId.COMPOSE_SCHEDULED_POST_DELETE_SUCCESS, null, {
                scheduleId: task.task_uuid,
            });
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to delete scheduled post.</Trans>);
            throw error;
        }
    }, [task.task_uuid]);

    const [, handleUpdate] = useAsyncFn(async () => {
        if (isFailed) {
            updateIsFailedSchedulePost(true);
            const sources = task.relation
                .filter((x) => x.status === ScheduleTaskStatus.Failed)
                .map((x) => resolveSocialSource(x.platform))
                .filter((x) => !!profilesAll[x]);

            if (sources) updateSources(sources);

            updateChars(first(task.relation)?.content ?? '');
            setEditorContent(first(task.relation)?.content ?? '');
            history.push('/');
            return;
        }

        if (isMedium) {
            openSchedulePostModal({
                action: 'update',
                task,
            });
        } else {
            openDraggablePopover({
                content: <SchedulePostSettings action="update" task={task} onClose={() => closeDraggablePopover()} />,
                enableOverflow: false,
            });
        }
    }, [
        task,
        isMedium,
        isFailed,
        history,
        profilesAll,
        updateIsFailedSchedulePost,
        setEditorContent,
        updateChars,
        updateSources,
    ]);

    return (
        <div className="border-b border-line p-3">
            <div className="flex items-center justify-between">
                <div
                    className={classNames('text-[12px] font-bold', {
                        'text-danger': isFailed,
                        'text-main': !isFailed,
                    })}
                >
                    {isFailed ? <Trans>FAILED POST</Trans> : <Trans>POST</Trans>}
                </div>
                {removeLoading ? (
                    <LoadingIcon size={20} className="cursor-pointer text-secondary" />
                ) : (
                    <Tooltip content={<Trans>Delete</Trans>}>
                        <DeleteIcon className="size-5 cursor-pointer text-secondary" onClick={handleRemove} />
                    </Tooltip>
                )}
            </div>
            <div className="my-2 cursor-pointer text-fourMain" onClick={handleUpdate}>
                <div className="line-clamp-5 min-h-[24px] break-words text-left text-medium leading-6">
                    {content}
                    {mediaTypes?.length ? (
                        <span>
                            <br /> {mediaTypes}
                        </span>
                    ) : null}
                </div>
            </div>
            <div className="flex gap-x-1">
                <span className="flex items-center gap-x-1 font-bold">
                    {uniq(
                        task.relation
                            .filter((x) => (isFailed ? x.status === ScheduleTaskStatus.Failed : true))
                            .map((x) => x.platform),
                    ).map((platform, index) => (
                        <SocialSourceIcon key={index} source={resolveSocialSource(platform)} size={20} />
                    ))}
                </span>
                <span className="text-[13px] font-medium leading-6 text-secondary">
                    {isFailed ? (
                        <Trans>
                            Saved on {dayjs(createdAt).format('ddd, MMM DD, YYYY')} at{' '}
                            {dayjs(createdAt).format('hh:mm A')}
                        </Trans>
                    ) : (
                        <Trans>
                            will send on {dayjs(task.schedule_at).format('ddd, MMM DD, YYYY')} at{' '}
                            {dayjs(task.schedule_at).format('hh:mm A')}
                        </Trans>
                    )}
                </span>
            </div>
        </div>
    );
});

function getScheduleTaskItemContent(task: ScheduleTask) {
    return <ScheduleTaskItem key={task.task_uuid} task={task} />;
}

export function ScheduleTaskList() {
    const isLogin = useIsLoginFirefly();

    const { data, fetchNextPage, isFetching, isFetchingNextPage, hasNextPage } = useSuspenseInfiniteQuery({
        queryKey: ['schedule-tasks', fireflySessionHolder.session?.profileId],
        queryFn: async ({ pageParam }) => {
            try {
                if (!isLogin) return createPageable([], createIndicator());

                return await getScheduledPosts(createIndicator(undefined, pageParam), [
                    ScheduleTaskStatus.Pending,
                    ScheduleTaskStatus.Failed,
                ]);
            } catch {
                return createPageable([], createIndicator());
            }
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        refetchOnMount: true,
        select: (data) => data.pages.flatMap((x) => x.data),
    });

    const onEndReached = useCallback(async () => {
        if (!hasNextPage || isFetching || isFetchingNextPage) {
            return;
        }
        await fetchNextPage();
    }, [fetchNextPage, hasNextPage, isFetching, isFetchingNextPage]);

    const { preferences, setPreference } = usePreferencesState();

    if (!data?.length) {
        return (
            <NoResultsFallback
                className="h-[478px] justify-center"
                message={
                    <p className="mt-10">
                        <Trans>There is no data available for display.</Trans>
                    </p>
                }
            />
        );
    }

    return (
        <div className="no-scrollbar box-border flex min-h-[478px] grow flex-col gap-1 overflow-auto p-3">
            {preferences.SHOW_SCHEDULE_POST_TIP ? (
                <div className="flex items-center gap-1.5 rounded-[4px] bg-bg p-3">
                    <InfoCircleIcon variant="filled" width={20} height={20} className="shrink-0 text-main" />
                    <div className="min-w-0 flex-1 text-left text-xs leading-4 text-main">
                        <Trans>
                            Turning off multi-device login will cause scheduled posts to fail. To ensure that posts are
                            sent as scheduled, please make sure that multi-device login remains turned on.
                        </Trans>
                    </div>
                    <CloseIcon
                        width={20}
                        height={20}
                        className="shrink-0 cursor-pointer text-main"
                        onClick={() => {
                            setPreference('SHOW_SCHEDULE_POST_TIP', false);
                        }}
                    />
                </div>
            ) : null}
            <VirtualList
                data={data}
                endReached={onEndReached}
                components={{
                    Footer: VirtualListFooter,
                }}
                className="no-scrollbar schedule-task-list box-border h-full min-h-0 flex-1"
                listKey={`$${ScrollListKey.SchedulePosts}`}
                computeItemKey={(index, item) => item.task_uuid}
                itemContent={(index, task) => getScheduleTaskItemContent(task)}
            />
        </div>
    );
}
