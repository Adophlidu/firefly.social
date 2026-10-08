import { createFileRoute } from '@tanstack/react-router';

import { SuccessView } from '#/components/SendTransactionModal/SuccessView.js';
import { sendSearchSchema } from '#/components/SendTransactionModal/types.js';

export const Route = createFileRoute('/send/success')({
    component: SuccessView,
    validateSearch: sendSearchSchema,
});
