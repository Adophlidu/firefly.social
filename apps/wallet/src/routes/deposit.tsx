import { createFileRoute, Outlet } from '@tanstack/react-router';

import { depositSearchSchema } from '#/helpers/deposit/depositSearch.js';

export const Route = createFileRoute('/deposit')({
    validateSearch: depositSearchSchema,
    component: DepositLayout,
});

function DepositLayout() {
    return (
        <main className="ui-v2 flex h-screen w-full flex-col overflow-hidden bg-pageBg">
            <Outlet />
        </main>
    );
}
