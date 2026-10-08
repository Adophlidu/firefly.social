import { createFileRoute } from '@tanstack/react-router';

import { FailedView } from '#/components/SendTransactionModal/FailedView.js';
import { sendSearchSchema } from '#/components/SendTransactionModal/types.js';

export const Route = createFileRoute('/send/failed')({
    component: FailedView,
    validateSearch: sendSearchSchema,
});
