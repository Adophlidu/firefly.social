import { Loading } from '@dimensiondev/ui/Loading';
import { ResponsiveModal } from '@dimensiondev/ui/ResponsiveModal';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type Ref, useState } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { ShareImageModalOpenProps, ShareImageModalRefType } from '#/modals/ShareImageModal/refs.js';

let aspectRatio = '1 / 1';
const ShareImageModalContent = dynamic(
    () => import('#/modals/ShareImageModal/ShareImageModalContent.js').then((m) => m.ShareImageModalContent),
    {
        ssr: false,
        loading: () => (
            <div className="w-full px-5 py-14">
                <div className="w-full" style={{ aspectRatio }}>
                    <Loading minHeight="100%" />
                </div>
            </div>
        ),
    },
);

interface Props {
    ref: Ref<ShareImageModalRefType>;
}

function isPortraitRatio(aspectRatio?: string) {
    if (!aspectRatio) return false;
    const [width, height] = aspectRatio.split('/').map((part) => Number.parseFloat(part));
    if (!width || !height) return false;
    return width / height < 1;
}

export function ShareImageModal({ ref }: Props) {
    const [props, setProps] = useState<ShareImageModalOpenProps>();

    const [open, dispatch] = useSingletonModal(ref, {
        name: 'share-image-modal',
        onOpen: (props) => {
            aspectRatio = props.aspectRatio || '1 / 1';
            setProps(props);
        },
        onClose: () => {
            setProps(undefined);
        },
    });

    if (!props?.imageUrl) return null;

    const onClose = () => {
        dispatch?.close();
    };

    return (
        <ResponsiveModal
            open={open}
            onClose={onClose}
            title={<Trans>Share image</Trans>}
            enableClose
            disableDialogClose={false}
            enableOverflow={false}
            className={cn('max-w-[90vw]', isPortraitRatio(props.aspectRatio) ? 'w-[300px]' : 'w-[480px]')}
            panelClassName="!p-0 !pt-0"
            sheetClassName="!p-0"
        >
            <ShareImageModalContent
                imageUrl={props.imageUrl}
                aspectRatio={props.aspectRatio}
                fileName={props.fileName}
                enableCopy={props.enableCopy}
                onPost={props.onPost}
                onClose={onClose}
            />
        </ResponsiveModal>
    );
}
