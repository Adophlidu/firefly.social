/// @vitest-environment jsdom
/// @vitest-environment-options { "url": "https://firefly.social/dm-iframe/" }

import { cleanup, fireEvent, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { ExternalLink } from '#/components/ExternalLink.js';
import { render } from '#tests/helpers/render.js';

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('#/bridge/host.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/bridge/host.js')>()),
    navigate,
}));

afterEach(() => {
    cleanup();
    navigate.mockReset();
});

describe('ExternalLink', () => {
    test('routes a firefly.social link through the host instead of loading the site inside the iframe', () => {
        render(createElement(ExternalLink, { title: 'https://firefly.social/post/abc?ref=dm' }));

        const link = screen.getByRole('link');
        // The DM app is served from firefly.social's own origin, so the shared component treats
        // this as a self-reference. Following it would nest the whole site in the message thread.
        expect(link.getAttribute('target')).toBe('_blank');

        const clicked = fireEvent.click(link);

        expect(navigate).toHaveBeenCalledWith('/post/abc?ref=dm');
        // Returning false from fireEvent.click means the default action was prevented.
        expect(clicked).toBe(false);
    });

    test('opens a third-party link in a new tab without involving the host', () => {
        render(createElement(ExternalLink, { title: 'https://example.com/article' }));

        const link = screen.getByRole('link');
        expect(link.getAttribute('target')).toBe('_blank');
        expect(link.getAttribute('rel')).toContain('noopener');

        const clicked = fireEvent.click(link);

        expect(navigate).not.toHaveBeenCalled();
        expect(clicked).toBe(true);
    });
});
