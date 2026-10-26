import { Loading } from '@dimensiondev/ui/Loading';
import { Modal } from '@dimensiondev/ui/Modal';
import { Trans } from '@lingui/react/macro';
import { useCallback, useState } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { CollectPostModalOpenProps, CollectPostModalRefType } from '#/modals/CollectPostModal/refs.js';

const PostCollect = dynamic(() => import('#/components/Posts/PostCollect.js').then((m) => m.PostCollect), {
    ssr: false,
    loading: () => <Loading minHeight={236} />,
});

interface Props {
    ref: React.Ref<CollectPostModalRefType>;
}

export function CollectPostModal({ ref }: Props) {
    const [props, setProps] = useState<CollectPostModalOpenProps>();
    const [open, dispatch] = useSingletonModal(ref, {
        name: 'collect-post-modal',
        onOpen: (props) => {
            setProps({
                post: props.post,
            });
        },
    });

    const handleClose = useCallback(() => dispatch?.close(), [dispatch]);

    return (
        <Modal
            disableDialogClose
            onClose={handleClose}
            open={open}
            title={<Trans>Collect Post</Trans>}
            enableClose
            className="w-[432px] max-w-[90vw]"
            panelClassName="p-0"
        >
            {props?.post ? <PostCollect post={props?.post} onClose={handleClose} /> : null}
        </Modal>
    );
}
