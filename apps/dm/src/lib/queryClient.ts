import { QueryClient } from '@tanstack/react-query';

/**
 * One client for the whole app. DM re-fetches on its own schedule — realtime invalidations plus a
 * five-minute fallback poll — so the window-focus refetch is off; it would otherwise fire a full
 * channel + message refresh every time the user tabs back to the host page.
 */
export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            retry: 1,
            staleTime: 15_000,
        },
    },
});
