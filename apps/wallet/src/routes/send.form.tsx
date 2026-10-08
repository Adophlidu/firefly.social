import { createFileRoute } from '@tanstack/react-router';

import { FormView } from '#/components/SendTransactionModal/FormView.js';
import { sendSearchSchema } from '#/components/SendTransactionModal/types.js';

export const Route = createFileRoute('/send/form')({
    component: FormView,
    validateSearch: sendSearchSchema,
});
