import { Modal } from '@dimensiondev/ui/Modal';
import { Trans } from '@lingui/react/macro';
import { useState } from 'react';

import { SchedulePostSettings } from '#/components/Compose/SchedulePostSettings.js';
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
        <Modal
            open={open}
            onClose={() => dispatch?.close()}
            title={<Trans>Schedule Post</Trans>}
            enableClose
            className="w-[355px] max-w-[90vw]"
            panelClassName="p-0"
        >
            <SchedulePostSettings task={task} action={action} onClose={() => dispatch?.close()} />
        </Modal>
    );
}
