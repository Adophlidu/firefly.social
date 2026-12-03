// @vitest-environment jsdom

import { QueryClient, QueryClientProvider, useSuspenseQuery } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SectionErrorBoundary } from '#/components/ErrorBoundary/index.js';

vi.mock('@dimensiondev/ui/LoadErrorFallback', () => ({
    LoadErrorFallback: ({ onRetry }: { onRetry: () => void }) => (
        <button type="button" onClick={onRetry}>
            Retry
        </button>
    ),
}));

function List({ queryFn }: { queryFn: () => Promise<string> }) {
    const { data } = useSuspenseQuery({ queryKey: ['list'], queryFn, retry: false });
    return <div>{data}</div>;
}

afterEach(cleanup);

describe('SectionErrorBoundary', () => {
    it('keeps its siblings when the section fails, and refetches on Retry', async () => {
        const queryFn = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce('loaded');
        vi.spyOn(console, 'error').mockImplementation(() => {});

        render(
            <QueryClientProvider client={new QueryClient()}>
                <div>tabs</div>
                <SectionErrorBoundary>
                    <Suspense fallback={<div>loading</div>}>
                        <List queryFn={queryFn} />
                    </Suspense>
                </SectionErrorBoundary>
            </QueryClientProvider>,
        );

        fireEvent.click(await screen.findByText('Retry'));
        expect(screen.getByText('tabs')).toBeTruthy();

        expect(await screen.findByText('loaded')).toBeTruthy();
        expect(queryFn).toHaveBeenCalledTimes(2);
    });
});
