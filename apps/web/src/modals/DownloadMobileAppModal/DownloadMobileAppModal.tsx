import { Modal } from '@dimensiondev/ui/Modal';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { Trans } from '@lingui/react/macro';

import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import { DownloadMobileAppContent } from '#/modals/DownloadMobileAppModal/DownloadMobileAppContent.js';
import type { DownloadMobileAppModalRefType } from '#/modals/DownloadMobileAppModal/refs.js';

interface Props {
    ref: React.Ref<DownloadMobileAppModalRefType>;
}

export function DownloadMobileAppModal({ ref }: Props) {
    const [open, dispatch, mounted] = useSingletonModal(ref, { name: 'download-mobile-app-modal' });

    return (
        <Modal open={open} onClose={() => dispatch?.close()}>
            <div className="relative w-[420px] max-w-[90vw] rounded-3xl bg-primaryBottom transition-all">
                <ModalTitle
                    enableClose
                    className="!p-6"
                    onClose={() => dispatch?.close()}
                    title={<Trans>Scan and Get Firefly Mobile App</Trans>}
                    closeTooltip={<Trans>Close</Trans>}
                />
                {mounted ? <DownloadMobileAppContent /> : null}
            </div>
        </Modal>
    );
}
