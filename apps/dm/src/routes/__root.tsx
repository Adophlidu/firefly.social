import { QueryClientProvider } from '@tanstack/react-query';
import { createRootRoute, Outlet } from '@tanstack/react-router';

import { queryClient } from '#/lib/queryClient.js';

export const Route = createRootRoute({
    component: RootLayout,
});

function RootLayout() {
    return (
        <QueryClientProvider client={queryClient}>
            {/* No max-width: the app fills whatever box the host iframe gives it — the full-page
                /messages surface, or the narrow floating panel. */}
            <div className="flex h-dvh w-full flex-col bg-primaryBottom text-main">
                <Outlet />
            </div>
        </QueryClientProvider>
    );
}
