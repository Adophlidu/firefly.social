import { LinguiContext } from '@lingui/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { env, errorHandler } = vi.hoisted(() => ({
    env: { production: true },
    errorHandler: vi.fn((_props: Record<string, unknown>) => null),
}));

vi.mock('@dimensiondev/constants', async (importOriginal) => {
    const actual = await importOriginal<Record<string, unknown>>();
    return {
        ...actual,
        get IS_PRODUCTION() {
            return env.production;
        },
    };
});
vi.mock('#/components/ErrorHandler.js', () => ({ ErrorHandler: errorHandler }));
vi.mock('#/hooks/useCopyText.js', () => ({ useCopyText: () => [false, vi.fn()] }));

import { CrashUI } from '#/components/ErrorBoundary/Crash.js';

const crash = {
    type: 'NetworkError',
    message: 'Failed to fetch https://api.firefly.land/v2/bookmark/find',
    stack: 'NetworkError: Failed to fetch\n    at fetchWithSession (chunk.js:1:1)',
};

function render(withI18n: boolean, onRetry = vi.fn()) {
    const ui = createElement(CrashUI, { ...crash, onRetry });
    const tree = withI18n ? createElement(LinguiContext.Provider, { value: {} as never }, ui) : ui;
    return renderToStaticMarkup(tree);
}

describe('CrashUI', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        env.production = true;
    });

    test('production shows the friendly card without the raw error', () => {
        const onRetry = vi.fn();
        const html = render(true, onRetry);

        expect(errorHandler.mock.lastCall?.[0]).toMatchObject({ reset: onRetry });
        expect(html).not.toContain(crash.message);
        expect(html).not.toContain('fetchWithSession');
    });

    test('outside the i18n providers it falls back to plain English', () => {
        const html = render(false);

        expect(errorHandler).not.toHaveBeenCalled();
        expect(html).toContain('Failed to load');
        expect(html).toContain('Retry');
        expect(html).not.toContain(crash.message);
    });

    test('non-production keeps the message and stack for debugging', () => {
        env.production = false;
        const html = render(true);

        expect(errorHandler).toHaveBeenCalled();
        expect(html).toContain(crash.message);
        expect(html).toContain('fetchWithSession');
    });
});
