// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));

import { HomeFeedLoadError } from '#/components/HomeFeedLoadError.js';

let originalLocation: Location;
let reload: ReturnType<typeof vi.fn>;

describe('HomeFeedLoadError', () => {
    beforeEach(() => {
        originalLocation = window.location;
        reload = vi.fn();
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: { ...originalLocation, reload },
        });
    });

    afterEach(() => {
        cleanup();
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: originalLocation,
        });
    });

    test('renders a visible error in server markup', () => {
        const html = renderToStaticMarkup(createElement(HomeFeedLoadError));

        expect(html).toContain('Failed to load');
        expect(html).toContain('Please try again.');
        expect(html).toContain('Retry');
        expect(html).toContain('min-h-80');
    });

    test('reloads the page from the Retry button', () => {
        render(createElement(HomeFeedLoadError));

        fireEvent.click(screen.getByRole('button', { name: /retry/i }));

        expect(reload).toHaveBeenCalledOnce();
    });
});
