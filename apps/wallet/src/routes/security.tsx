import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/security')({
    component: RouteComponent,
});

function RouteComponent() {
    return (
        <div className="ui-v2 flex min-h-full w-full flex-1 flex-col items-center bg-ui-v2-surface-background">
            <div className="flex w-full max-w-[800px] flex-1 flex-col">
                <Outlet />
            </div>
        </div>
    );
}
