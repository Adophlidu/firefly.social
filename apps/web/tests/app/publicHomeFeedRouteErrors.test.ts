import type { ComponentType } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { errorHandler, reportError } = vi.hoisted(() => ({
    errorHandler: vi.fn((_props: Record<string, unknown>) => null),
    reportError: vi.fn(),
}));

vi.mock('@dimensiondev/exception-tracker', () => ({
    ExceptionId: { CHUNK_LOAD_ERROR: 'chunk-load-error', UI_CRASH: 'ui-crash' },
    isChunkLoadError: vi.fn(() => false),
}));
vi.mock('@dimensiondev/exception-tracker/client', () => ({ useReportErrorOnce: reportError }));
vi.mock('#/components/ErrorHandler.js', () => ({ ErrorHandler: errorHandler }));

import ActivitiesError from '#/app/[locale]/(normal)/(home)/(discover)/activities/error.js';
import PostsError from '#/app/[locale]/(normal)/(home)/(discover)/posts/error.js';
import PredictionError from '#/app/[locale]/(normal)/(home)/(discover)/predictions/error.js';
import WorldCupFeedError from '#/app/[locale]/(normal)/(home)/(discover)/world-cup-feed/error.js';

interface ErrorProps {
    error: Error;
    retry: () => void;
}

const routes: Array<[string, ComponentType<ErrorProps>]> = [
    ['/posts', PostsError],
    ['/activities', ActivitiesError],
    ['/predictions', PredictionError],
    ['/world-cup-feed', WorldCupFeedError],
];

describe('public Home feed route errors', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test.each(routes)('%s forwards the route retry callback', (_route, ErrorBoundary) => {
        const error = new Error('server render failed');
        const retry = vi.fn();

        renderToStaticMarkup(createElement(ErrorBoundary, { error, retry }));

        expect(errorHandler.mock.lastCall?.[0]).toMatchObject({
            className: 'h-auto min-h-80',
            error,
            reset: retry,
        });
    });
});
