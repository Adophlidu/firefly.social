import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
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
        <Modal disableDialogClose onClose={handleClose} open={open}>
            <ClickableArea className="relative w-[432px] max-w-[90vw] rounded-xl bg-lightBottom shadow-popover transition-all dark:bg-darkBottom dark:text-gray-950">
                <div className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-t-[12px] p-4">
                    <CloseButton onClick={handleClose} />
                    <div className="shrink grow basis-0 text-center text-lg font-bold leading-snug text-main">
                        <Trans>Collect Post</Trans>
                    </div>
                    <div className="relative size-6" />
                </div>
                {props?.post ? <PostCollect post={props?.post} onClose={handleClose} /> : null}
            </ClickableArea>
        </Modal>
    );
}
