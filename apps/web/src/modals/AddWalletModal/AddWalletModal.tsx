import { EMPTY_LIST } from '@dimensiondev/constants';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { Popover } from '@dimensiondev/ui/Popover';
import { Trans } from '@lingui/react/macro';
import { type Ref, useState } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { AddWalletModalOpenProps, AddWalletModalRefType } from '#/modals/AddWalletModal/refs.js';

interface Props {
    ref: Ref<AddWalletModalRefType>;
}

const SelectNetworkModalContent = dynamic(() => import('#/modals/AddWalletModal/SelectNetworkModalUI.js'), {
    ssr: false,
    loading: () => null,
});

export function AddWalletModal({ ref }: Props) {
    const isMedium = useIsMedium();
    const [{ connections }, setProps] = useState<AddWalletModalOpenProps>({
        connections: EMPTY_LIST,
    });
    const [open, dispatch, mounted] = useSingletonModal(ref, {
        name: 'add-wallet-modal',
        onOpen: (props) => {
            setProps(props);
        },
        onClose: () => {
            setProps({ connections: EMPTY_LIST });
        },
    });

    const closeModal = () => dispatch?.abort?.(new Error(`User reject`));

    if (!isMedium) {
        return (
            <Popover open={open} onClose={closeModal}>
                {mounted ? (
                    <SelectNetworkModalContent
                        onConfirm={(result) => dispatch?.close({ response: result })}
                        onClose={(reason) => dispatch?.abort?.(reason)}
                        connections={connections}
                    />
                ) : null}
            </Popover>
        );
    }

    return (
        <Modal open={open} onClose={closeModal}>
            <div className="h-[212px] rounded-xl bg-lightBottom transition-all dark:bg-darkBottom">
                <div
                    className="relative inline-flex items-center justify-center gap-2 rounded-t-xl p-4 text-center md:h-[56px] md:w-[600px]"
                    style={{ background: 'var(--m-modal-title-bg)' }}
                >
                    <CloseButton onClick={closeModal} className="absolute left-4 top-4" />
                    <div className="text-lg font-bold leading-6 text-main">
                        <Trans>Select Network</Trans>
                    </div>
                </div>
                {mounted ? (
                    <SelectNetworkModalContent
                        onConfirm={(result) => dispatch?.close({ response: result })}
                        onClose={(reason) => dispatch?.abort?.(reason)}
                        connections={connections}
                    />
                ) : (
                    <div className="flex flex-1 items-center justify-center">
                        <LoadingIcon />
                    </div>
                )}
            </div>
        </Modal>
    );
}
