import { createFileRoute, redirect } from '@tanstack/react-router';

import { RoutePath, sendSearchSchema } from '#/components/SendTransactionModal/types.js';

export const Route = createFileRoute('/send/')({
    validateSearch: sendSearchSchema,
    // `/send` is only an entry point; carry the account deep link through.
    beforeLoad: ({ search }) => {
        throw redirect({ to: RoutePath.SelectToken, search, replace: true });
    },
});
