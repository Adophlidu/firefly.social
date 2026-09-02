import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
    render as baseRender,
    renderHook as baseRenderHook,
    type RenderHookOptions,
    type RenderHookResult,
    type RenderOptions,
    type RenderResult,
} from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';

/**
 * Renders under the providers the app itself mounts. `<Trans>` and `useLingui()` throw outside an
 * `I18nProvider`, and every DM query hook needs a query client, so tests that touch either would
 * otherwise each have to rebuild the same wrapper.
 *
 * The Lingui instance is the singleton `tests/setup.ts` activates with an empty catalog, so
 * translated text renders as its English source.
 */
function createWrapper() {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false, gcTime: 0 },
            mutations: { retry: false },
        },
    });

    return function Wrapper({ children }: { children: ReactNode }) {
        return (
            <I18nProvider i18n={i18n}>
                <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
            </I18nProvider>
        );
    };
}

export function render(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>): RenderResult {
    return baseRender(ui, { ...options, wrapper: createWrapper() });
}

export function renderHook<Result, Props>(
    hook: (initialProps: Props) => Result,
    options?: Omit<RenderHookOptions<Props>, 'wrapper'>,
): RenderHookResult<Result, Props> {
    return baseRenderHook(hook, { ...options, wrapper: createWrapper() });
}
