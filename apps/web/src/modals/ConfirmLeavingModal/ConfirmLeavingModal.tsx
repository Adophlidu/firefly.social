import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { isSameOriginUrl } from '@dimensiondev/utils/isSameOriginUrl';
import { Trans } from '@lingui/react/macro';

import { closeConfirmLeavingModal } from '#/controllers/openConfirmLeavingModal.js';
import { closeConfirmModal, openConfirmModal } from '#/controllers/openConfirmModal.js';
import { getLinkDestinationHost } from '#/helpers/getLinkDestinationHost.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { ConfirmLeavingModalRefType } from '#/modals/ConfirmLeavingModal/refs.js';

const WHITELIST: Array<string | ((url: string) => boolean)> = [
    (url) => isSameOriginUrl(url, location.origin),
    SITE_URL_OFFICIAL,
];

interface Props {
    ref: React.Ref<ConfirmLeavingModalRefType>;
}

export function ConfirmLeavingModal({ ref }: Props) {
    useSingletonModal(ref, {
        name: 'confirm-leaving-modal',
        onOpen: async (url) => {
            // urls in the whitelist will not trigger the modal
            if (WHITELIST.some((x) => (typeof x === 'function' ? x(url) : isSameOriginUrl(url, x)))) {
                setTimeout(() => {
                    closeConfirmModal(true);
                    closeConfirmLeavingModal(true);
                }, 100);
                return;
            }

            // The link text is whatever the author typed, so name the host the link really opens.
            const destination = getLinkDestinationHost(url) ?? url;

            openConfirmModal({
                title: <Trans>Leaving Firefly</Trans>,
                content: (
                    <div className="flex flex-col gap-3 text-main">
                        <div>
                            <Trans>You are about to open:</Trans>
                            <strong className="line-clamp-3 break-all font-bold">{destination}</strong>
                        </div>
                        <div>
                            <Trans>
                                Please be cautious when connecting your wallet, as malicious websites may attempt to
                                access your funds.
                            </Trans>
                        </div>
                    </div>
                ),
                onConfirm() {
                    closeConfirmModal(true);
                    closeConfirmLeavingModal(true);
                },
                onCancel() {
                    closeConfirmModal(false);
                    closeConfirmLeavingModal(false);
                },
            });
        },
    });

    return null;
}
