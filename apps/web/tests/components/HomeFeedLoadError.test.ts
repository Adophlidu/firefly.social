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

        expect(html).toContain('Something went wrong. Please try again.');
        expect(html).toContain('Refresh');
        expect(html).toContain('min-h-80');
    });

    test('reloads the page from the refresh button', () => {
        render(createElement(HomeFeedLoadError));

        fireEvent.click(screen.getByRole('button', { name: /refresh/i }));

        expect(reload).toHaveBeenCalledOnce();
    });
});
