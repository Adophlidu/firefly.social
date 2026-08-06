import { createFileRoute, Outlet, useLocation } from '@tanstack/react-router';

import { PerpsAccountModeGuard } from '#/components/Perps/PerpsAccountModeGuard.js';

export const Route = createFileRoute('/perps')({
    component: PerpsLayout,
});

function PerpsLayout() {
    const { pathname } = useLocation();
    const allowAccessWithoutUnified = ['/perps/deposit', '/perps/withdraw', '/perps/history', '/perps/token'].includes(
        pathname,
    );
    const shouldCheckAccountMode = !allowAccessWithoutUnified || pathname === '/perps/deposit';

    const content = shouldCheckAccountMode ? (
        <PerpsAccountModeGuard allowAccessWithoutUnified={allowAccessWithoutUnified}>
            <Outlet />
        </PerpsAccountModeGuard>
    ) : (
        <Outlet />
    );

    return <div className="flex size-full min-h-0 flex-col overflow-hidden">{content}</div>;
}
