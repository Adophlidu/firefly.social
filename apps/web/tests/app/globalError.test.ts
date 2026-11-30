import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { reportError } = vi.hoisted(() => ({ reportError: vi.fn() }));

vi.mock('@dimensiondev/exception-tracker/client', () => ({ useReportErrorOnce: reportError }));

import GlobalError from '#/app/global-error.js';
import { FireflyUnauthorizedError } from '#/constants/error.js';

function render(error: Error) {
    return renderToStaticMarkup(createElement(GlobalError, { error, retry: () => {} }));
}

describe('global-error', () => {
    beforeEach(() => {
        reportError.mockClear();
    });

    test('shows the signed-out screen without reporting a sign-out', () => {
        const html = render(new FireflyUnauthorizedError());

        expect(html).toContain('signed out');
        expect(reportError).toHaveBeenCalledWith(null, expect.anything());
    });

    test('reports a real crash as ui_crash', () => {
        const error = new TypeError('x is undefined');
        const html = render(error);

        expect(html).toContain('Something went wrong');
        expect(reportError).toHaveBeenCalledWith(
            error,
            expect.objectContaining({ exceptionId: 'ui_crash', tags: expect.objectContaining({ kind: 'crash' }) }),
        );
    });
});
