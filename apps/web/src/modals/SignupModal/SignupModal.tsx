import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { Trans } from '@lingui/react/macro';
import { type Ref, useCallback, useState } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { SignupModalCloseProps, SignupModalOpenProps, SignupModalRefType } from '#/modals/SignupModal/refs.js';

const SignupModalContent = dynamic(
    () => import('#/modals/SignupModal/SignupModalContent.js').then((m) => m.SignupModalContent),
    {
        ssr: false,
        loading: () => (
            <div className="flex size-full items-center justify-center">
                <LoadingIcon />
            </div>
        ),
    },
);

interface Props {
    ref: Ref<SignupModalRefType>;
}

export function SignupModal({ ref }: Props) {
    const [props, setProps] = useState<SignupModalOpenProps>();
    const [loading, setLoading] = useState(false);
    const [open, dispatch] = useSingletonModal(ref, {
        name: 'signup-modal',
        onOpen: (props) => {
            setProps(props);
        },
        onClose: () => {
            setProps(undefined);
            setLoading(false);
        },
    });
    const onClose = useCallback(
        (props: SignupModalCloseProps) => {
            if (!loading) {
                dispatch?.close(props);
            }
        },
        [dispatch, loading],
    );

    if (!props) return null;

    return (
        <Modal open={open} onClose={onClose}>
            <div className="relative flex h-screen w-screen flex-col bg-primaryBottom transition-all md:h-[500px] md:w-[400px] md:max-w-[90vw] md:rounded-xl">
                <ModalTitle
                    className="!py-3"
                    onClose={onClose}
                    buttonDisabled={loading}
                    title={<Trans>Create {resolveSourceName(props.source)} Profile</Trans>}
                    closeTooltip={<Trans>Close</Trans>}
                />
                <div className="min-h-0 w-full flex-1 overflow-hidden">
                    <SignupModalContent source={props.source} onClose={onClose} onLoadingChange={setLoading} />
                </div>
            </div>
        </Modal>
    );
}
