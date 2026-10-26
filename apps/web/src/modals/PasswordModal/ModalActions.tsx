import { PasswordStep, PasswordWorkflow } from '@dimensiondev/enums';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface ModalActionsProps {
    workflow: PasswordWorkflow;
    step: PasswordStep;
    confirmDisabled?: boolean;
    confirmLoading?: boolean;
    onConfirm?: () => void;
    onCancel?: () => void;
}

export const ModalActions = memo<ModalActionsProps>(function ModalActions({
    workflow,
    step,
    confirmDisabled,
    confirmLoading,
    onConfirm,
    onCancel,
}) {
    const confirmText = [
        [PasswordWorkflow.Set, [PasswordStep.SetPassword]],
        [PasswordWorkflow.Change, [PasswordStep.ChangePassword]],
        [PasswordWorkflow.Reset, [PasswordStep.SetPassword]],
        [PasswordWorkflow.Verify, [PasswordStep.VerifyPassword]],
    ].some(([w, s]) => w === workflow && s.includes(step)) ? (
        <Trans>Continue</Trans>
    ) : (
        <Trans>Confirm</Trans>
    );

    return (
        <div className="flex items-center gap-2">
            <ActionButton variant="secondary" onClick={onCancel}>
                <Trans>Cancel</Trans>
            </ActionButton>
            <ActionButton disabled={confirmDisabled} loading={confirmLoading} onlyLoading onClick={onConfirm}>
                {confirmText}
            </ActionButton>
        </div>
    );
});
