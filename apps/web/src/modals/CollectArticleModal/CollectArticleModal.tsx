import { Modal } from '@dimensiondev/ui/Modal';
import { delay } from '@dimensiondev/utils/delay';
import { Trans } from '@lingui/react/macro';
import { useState } from 'react';

import { ArticleCollect } from '#/components/Article/ArticleCollect.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { CollectArticleModalOpenProps, CollectArticleModalRefType } from '#/modals/CollectArticleModal/refs.js';

interface Props {
    ref: React.Ref<CollectArticleModalRefType>;
}

export function CollectArticleModal({ ref }: Props) {
    const [props, setProps] = useState<CollectArticleModalOpenProps>();
    const [open, dispatch] = useSingletonModal(ref, {
        onOpen: (props) => {
            setProps(props);
        },
        onClose: async () => {
            await delay(300);
            setProps(undefined);
        },
    });

    return (
        <Modal
            onClose={() => dispatch?.close()}
            open={open}
            title={<Trans>Collect Article</Trans>}
            enableClose
            className="w-[432px] max-w-[90vw]"
            panelClassName="p-0"
        >
            {props?.article ? <ArticleCollect article={props.article} /> : null}
        </Modal>
    );
}
