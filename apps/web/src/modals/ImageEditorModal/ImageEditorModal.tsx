import { Loading } from '@dimensiondev/ui/Loading';
import { Modal } from '@dimensiondev/ui/Modal';
import { Trans } from '@lingui/react/macro';
import { useState } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { ImageEditorModalOpenProps, ImageEditorModalRefType } from '#/modals/ImageEditorModal/refs.js';

interface Props {
    ref: React.Ref<ImageEditorModalRefType>;
}

const ImageEditorContent = dynamic(
    () => import('#/components/ImageEditorContent.js').then((m) => m.ImageEditorContent),
    {
        ssr: false,
        loading: () => <Loading />,
    },
);

export function ImageEditorModal({ ref }: Props) {
    const [props, setProps] = useState<ImageEditorModalOpenProps>();
    const [open, dispatch] = useSingletonModal(ref, {
        name: 'image-editor-modal',
        onOpen(props) {
            setProps(props);
        },
    });
    if (!open || !props) return null;

    return (
        <Modal
            open={open}
            onClose={() => dispatch?.close(null)}
            onBack={() => dispatch?.close(null)}
            title={<Trans>Edit Image</Trans>}
            enableBack
            className="w-screen overflow-hidden md:max-h-[800px] md:w-[455px]"
            titleClassName="pt-safe-offset-4"
            panelClassName="p-0"
        >
            <ImageEditorContent {...props} onSave={(file) => dispatch?.close(file)} />
        </Modal>
    );
}
