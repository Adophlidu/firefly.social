import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_home/transactions')({
    // Activities moved under the Tokens portfolio page (FW-8181); keep old deep
    // links working.
    beforeLoad: () => {
        throw redirect({ to: '/tokens/activities', replace: true });
    },
    component: () => null,
});
