import { RenaissTransferStatus } from '#/types.js';

/** Whether a deposit or withdraw status is final (`success` or `fail`); anything else is still pending. */
export function isRenaissTransferSettled(status: RenaissTransferStatus | (string & {}) | null | undefined) {
    return status === RenaissTransferStatus.Success || status === RenaissTransferStatus.Fail;
}
