/// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type MouseEvent } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { Media } from '#/components/Compose/Media.js';

vi.mock('@lingui/core/macro', () => ({
    t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values),
    plural: (count: number, forms: { one: string; other: string }) => (count === 1 ? forms.one : forms.other),
}));
vi.mock('#/components/Compose/useUpdateImages.js', () => ({ useUpdateImages: () => vi.fn() }));
vi.mock('#/components/Compose/useUpdateVideos.js', () => ({ useUpdateVideos: () => vi.fn() }));
vi.mock('#/providers/telemetry/captureClickEvent.js', () => ({ captureImageAddClickEvent: vi.fn() }));
vi.mock('#/helpers/getCurrentPostImageLimits.js', () => ({
    getCurrentPostImageLimits: () => 4,
    getCurrentPostGifLimits: () => 4,
    getCurrentPostVideoLimits: () => 1,
}));
vi.mock('#/hooks/useCompositePost.js', () => ({
    useCompositePost: () => ({ availableSources: [Source.Lens], images: [], videos: [] }),
}));
vi.mock('#/store/useComposeStore.js', () => ({ useComposeStateStore: () => ({ type: 'compose' }) }));

/** Stands in for `MenuGroup`, whose default click handler cancels every click inside the panel. */
function renderInMenuPanel() {
    const cancelClick = (event: MouseEvent) => {
        event.stopPropagation();
        event.preventDefault();
    };
    render(createElement('div', { onClick: cancelClick }, createElement(Media, { close: vi.fn() })));
}

describe('Media', () => {
    afterEach(cleanup);

    test.each([
        ['Image', 'image/png'],
        ['Video', 'video/mp4'],
    ])('the %s item opens the file chooser inside a menu panel', (label, mime) => {
        renderInMenuPanel();
        const input = [...document.querySelectorAll<HTMLInputElement>('input[type="file"]')].find((element) =>
            element.accept.includes(mime),
        );
        if (!input) throw new Error(`no file input for ${mime}`);

        let inputClick: Event | undefined;
        input.addEventListener('click', (event) => {
            inputClick = event;
        });

        fireEvent.click(screen.getByRole('menuitem', { name: label }));

        // A cancelled click never opens the browser's file chooser.
        expect(inputClick).toBeDefined();
        expect(inputClick?.defaultPrevented).toBe(false);
    });
});
