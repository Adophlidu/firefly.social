'use client';

import { initGlobalErrorHandlers } from '@dimensiondev/exception-tracker';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { initExceptionTracker } from '#/configs/exceptionTracker.js';
import { queryClient } from '#/configs/queryClient.js';

initExceptionTracker();
initGlobalErrorHandlers();

export function QueryClientProviders({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
