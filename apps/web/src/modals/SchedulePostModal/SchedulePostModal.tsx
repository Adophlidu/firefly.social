import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { Modal } from '@dimensiondev/ui/Modal';
import { Trans } from '@lingui/react/macro';
import { useState } from 'react';

import { SchedulePostSettings } from '#/components/Compose/SchedulePostSettings.js';
import { stopEvent } from '#/helpers/stopEvent.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { SchedulePostModalRefType } from '#/modals/SchedulePostModal/refs.js';
import type { ScheduleTask } from '#/providers/types/Firefly.js';

interface Props {
    ref: React.Ref<SchedulePostModalRefType>;
}

export function SchedulePostModal({ ref }: Props) {
    const [action, setAction] = useState<'create' | 'update'>('create');

    const [task, setTask] = useState<ScheduleTask>();

    const [open, dispatch] = useSingletonModal(ref, {
        name: 'schedule-post-modal',
        onOpen({ action, task }) {
            setAction(action);
            setTask(task);
        },
    });

    if (!open) return;

    return (
        <Modal open={open} onClose={() => dispatch?.close()}>
            <div
                className="relative w-[355px] max-w-[90vw] rounded-xl bg-lightBottom shadow-popover transition-all dark:bg-darkBottom dark:text-gray-950"
                onClick={stopEvent}
            >
                <div className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-t-[12px] p-4">
                    <CloseButton onClick={() => dispatch?.close()} />
                    <div className="shrink grow basis-0 text-center text-lg font-bold leading-snug text-main">
                        <Trans>Schedule Post</Trans>
                    </div>
                    <div className="relative size-6" />
                </div>

                <SchedulePostSettings task={task} action={action} onClose={() => dispatch?.close()} />
            </div>
        </Modal>
    );
}
