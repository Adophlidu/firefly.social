import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Modal } from '@dimensiondev/ui/Modal';
import { TextOverflowTooltip } from '@dimensiondev/ui/TextOverflowTooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type Ref, useState } from 'react';

import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { ConfirmModalOpenProps, ConfirmModalRefType } from '#/modals/ConfirmModal/refs.js';

interface Props {
    ref: Ref<ConfirmModalRefType>;
}

export function ConfirmModal({ ref }: Props) {
    const [props, setProps] = useState<ConfirmModalOpenProps>();

    const [open, dispatch] = useSingletonModal(ref, {
        name: 'confirm-modal',
        onOpen: (props) => {
            setProps({
                ...props,
                variant: props.variant || 'danger',
                enableConfirmButton: props.enableConfirmButton ?? true,
                enableCancelButton: props.enableCancelButton ?? false,
                enableCloseButton: props.enableCloseButton ?? true,
                disableBackdropClose: props.disableBackdropClose ?? false,
                textOverflowTooltip: props.textOverflowTooltip ?? true,
            });
        },
        onClose: () => setProps(undefined),
    });

    if (!props) return null;

    const onCancel = () => {
        props.onCancel?.();
        dispatch?.close(null);
    };

    return (
        <Modal
            disableBackdropClose={props.disableBackdropClose}
            open={open}
            onClose={onCancel}
            title={
                props.textOverflowTooltip && props.title ? (
                    <TextOverflowTooltip content={props.title}>
                        <div className="truncate">{props.title}</div>
                    </TextOverflowTooltip>
                ) : (
                    props.title || <Trans>Confirmation</Trans>
                )
            }
            enableClose={props.enableCloseButton ? 'escape' : false}
            className={cn(
                'bg-bgModal',
                props.resetSize ? '' : 'w-[320px] max-w-[clamp(386px,90vw,95vw)] md:w-[355px]',
                props.modalClass,
            )}
            panelClassName="contents"
        >
            <div
                style={props.contentStyle}
                className={cn('flex min-w-0 flex-1 flex-col gap-6 break-words p-6 pt-0', props.contentClass)}
            >
                {props.content}
                {props.enableCancelButton || props.enableConfirmButton ? (
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-col-reverse gap-4 md:flex-row md:gap-3">
                            {props.enableCancelButton ? (
                                <ActionButton
                                    size="modal"
                                    variant="secondary"
                                    onClick={() => {
                                        props.onCancel?.();
                                        dispatch?.close(false);
                                    }}
                                >
                                    {props.cancelButtonText || <Trans>Cancel</Trans>}
                                </ActionButton>
                            ) : null}
                            {props.enableConfirmButton ? (
                                <ActionButton
                                    size="modal"
                                    variant={props.variant === 'normal' ? 'primary' : props.variant}
                                    className={props.confirmButtonClass}
                                    onClick={() => {
                                        props.onConfirm?.();
                                        dispatch?.close(true);
                                    }}
                                >
                                    {props.confirmButtonText || <Trans>Confirm</Trans>}
                                </ActionButton>
                            ) : null}
                        </div>
                        {props.errorMessage ? (
                            <p className="text-center text-sm text-danger">{props.errorMessage}</p>
                        ) : null}
                    </div>
                ) : null}
            </div>
        </Modal>
    );
}
