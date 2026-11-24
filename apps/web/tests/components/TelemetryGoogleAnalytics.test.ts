/// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { TelemetryGoogleAnalytics } from '#/components/TelemetryGoogleAnalytics.js';

const state = vi.hoisted(() => ({ pathname: '/posts' }));

vi.mock('#/esm/navigation.js', () => ({ usePathname: () => state.pathname }));
vi.mock('#/esm/Script.js', () => ({
    Script: ({
        id,
        src,
        strategy,
        dangerouslySetInnerHTML,
    }: {
        id: string;
        src?: string;
        strategy?: string;
        dangerouslySetInnerHTML?: { __html: string };
    }) =>
        createElement('script', {
            id,
            'data-src': src,
            'data-strategy': strategy ?? 'afterInteractive',
            'data-inline': dangerouslySetInnerHTML?.__html,
        }),
}));

function renderAt(pathname: string) {
    state.pathname = pathname;
    const { container } = render(createElement(TelemetryGoogleAnalytics, { gaId: 'G-TEST' }));
    const init = container.querySelector('#_next-ga-init') as HTMLElement;
    const lib = container.querySelector('#_next-ga') as HTMLElement;
    return { init, lib };
}

describe('TelemetryGoogleAnalytics', () => {
    afterEach(cleanup);

    test('queues the config after hydration and loads gtag.js on idle', () => {
        const { init, lib } = renderAt('/posts');

        expect(init.dataset.strategy).toBe('afterInteractive');
        expect(init.dataset.inline).toContain(`gtag('config', "G-TEST");`);
        expect(lib.dataset.strategy).toBe('lazyOnload');
        expect(lib.dataset.src).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST');
    });

    test('leaves the page_view to the campaign iframe on event shells', () => {
        const { init, lib } = renderAt('/event/cs2');

        expect(init.dataset.inline).toContain(`gtag('config', "G-TEST", { send_page_view: false });`);
        expect(lib.dataset.strategy).toBe('lazyOnload');
    });
});
