import { Loading } from '@dimensiondev/ui/Loading';
import { Modal } from '@dimensiondev/ui/Modal';
import { useState } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { FrameViewerModalOpenProps } from '#/modals/FrameViewerModal/FrameViewerModalContent.js';
import { FrameViewerModalHeader } from '#/modals/FrameViewerModal/FrameViewerModalHeader.js';
import type { FrameViewerModalRefType } from '#/modals/FrameViewerModal/refs.js';

interface Props {
    ref: React.Ref<FrameViewerModalRefType>;
}

const FrameViewerModalContent = dynamic(() => import('#/modals/FrameViewerModal/FrameViewerModalContent.js'), {
    ssr: false,
    loading: () => <Loading className="flex-1 bg-lightBottom dark:bg-darkBottom" />,
});

export function FrameViewerModal({ ref }: Props) {
    const [props, setProps] = useState<FrameViewerModalOpenProps | null>(null);
    const [open, dispatch] = useSingletonModal(ref, {
        name: 'frame-viewer-modal',
        onOpen(props) {
            setProps(props);
        },
        onClose() {
            setProps(null);
        },
    });

    if (!open || !props) return null;

    return (
        <Modal disableDialogClose open={open} onClose={() => dispatch?.close()}>
            <div className="relative flex h-[755px] w-[424px] flex-col overflow-hidden rounded-xl">
                <FrameViewerModalHeader props={props} setProps={setProps} onClose={() => dispatch?.close()} />
                <FrameViewerModalContent
                    open={open}
                    props={props}
                    setProps={setProps}
                    onClose={() => dispatch?.close()}
                />
            </div>
        </Modal>
    );
}
