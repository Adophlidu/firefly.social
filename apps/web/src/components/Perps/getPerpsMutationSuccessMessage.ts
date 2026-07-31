import type { PerpsMutationSettled } from '@dimensiondev/iframe-bridge';
import { t } from '@lingui/core/macro';

export function getPerpsMutationSuccessMessage(result: PerpsMutationSettled) {
    if (result.status !== 'success') return;

    switch (result.operation) {
        case 'place-order':
            return t`Order submitted.`;
        case 'add-margin':
            return t`Margin added.`;
        case 'edit-tpsl':
            return t`TP/SL update submitted.`;
        case 'market-close':
        case 'limit-close':
            return t`Close order submitted.`;
        case 'cancel-order':
            return t`Order canceled.`;
        case 'modify-order':
            return t`Order update submitted.`;
        case 'cancel-all':
            return t`Orders canceled.`;
        case 'close-all':
            return t`Close orders submitted.`;
        case 'deposit':
            return t`Deposit submitted.`;
        case 'withdraw':
            return t`Withdrawal submitted.`;
    }
}
