// @vitest-environment jsdom

import { QueryClient, QueryClientProvider, useSuspenseQuery } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Component, type ReactNode, Suspense } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ErrorHandler } from '#/components/ErrorHandler.js';

vi.mock('@dimensiondev/ui/LoadErrorFallback', () => ({
    LoadErrorFallback: ({ onRetry }: { onRetry: () => void }) => (
        <button type="button" onClick={onRetry}>
            Retry
        </button>
    ),
}));

// Stands in for the boundary Next.js builds from a route's error.tsx: reset() clears the error and remounts children.
class RouteErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
    override state = { error: null as Error | null };

    static getDerivedStateFromError(error: Error) {
        return { error };
    }

    override render() {
        const { error } = this.state;
        if (error) return <ErrorHandler error={error} reset={() => this.setState({ error: null })} />;
        return this.props.children;
    }
}

function List({ queryFn }: { queryFn: () => Promise<string> }) {
    const { data } = useSuspenseQuery({ queryKey: ['list'], queryFn, retry: false });
    return <div>{data}</div>;
}

afterEach(cleanup);

describe('ErrorHandler', () => {
    it('refetches a failed suspense query on Retry', async () => {
        const queryFn = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce('loaded');
        vi.spyOn(console, 'error').mockImplementation(() => {});

        render(
            <QueryClientProvider client={new QueryClient()}>
                <RouteErrorBoundary>
                    <Suspense fallback={<div>loading</div>}>
                        <List queryFn={queryFn} />
                    </Suspense>
                </RouteErrorBoundary>
            </QueryClientProvider>,
        );

        fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));

        expect(await screen.findByText('loaded')).toBeTruthy();
        expect(queryFn).toHaveBeenCalledTimes(2);
    });
});
