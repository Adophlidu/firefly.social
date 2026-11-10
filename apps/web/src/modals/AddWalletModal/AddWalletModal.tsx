import { EMPTY_LIST } from '@dimensiondev/constants';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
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
            <BottomSheet open={open} onClose={closeModal}>
                {mounted ? (
                    <SelectNetworkModalContent
                        onConfirm={(result) => dispatch?.close({ response: result })}
                        onClose={(reason) => dispatch?.abort?.(reason)}
                        connections={connections}
                    />
                ) : null}
            </BottomSheet>
        );
    }

    return (
        <Modal
            open={open}
            onClose={closeModal}
            title={<Trans>Select Network</Trans>}
            enableClose
            className="h-[212px] w-[600px]"
            titleClassName="[background:var(--m-modal-title-bg)]"
            panelClassName="p-0"
        >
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
        </Modal>
    );
}
