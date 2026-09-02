import { createRootRoute, Outlet } from '@tanstack/react-router';

export const Route = createRootRoute({
    component: RootLayout,
});

function RootLayout() {
    return (
        <div className="mx-auto flex min-h-screen w-full max-w-[800px] flex-col bg-primaryBottom text-main">
            <Outlet />
        </div>
    );
}
