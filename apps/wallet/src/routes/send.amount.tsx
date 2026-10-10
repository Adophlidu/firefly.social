import { createFileRoute } from '@tanstack/react-router';

import { EnterAmountView } from '#/components/SendTransactionModal/EnterAmountView.js';
import { sendSearchSchema } from '#/components/SendTransactionModal/types.js';

export const Route = createFileRoute('/send/amount')({
    component: EnterAmountView,
    validateSearch: sendSearchSchema,
});
