/// @vitest-environment jsdom

import type * as OrbChat from '@dimensiondev/orb-chat';
import type { GifPickerProps } from '@dimensiondev/ui/GifPicker';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { DmGifPicker } from '#/components/DirectMessages/DmGifPicker.js';
import type { DmGif } from '#/services/fetchDmGifs.js';
import { fetchDmGifs } from '#/services/fetchDmGifs.js';
import { render } from '#tests/helpers/render.js';

const { pickerProps } = vi.hoisted(() => ({ pickerProps: { current: null as GifPickerProps<DmGif> | null } }));

// The picker shell itself is covered by tests/components/GifPicker.test.ts; here
// only the props the DM wrapper feeds it matter.
vi.mock('@dimensiondev/ui/GifPicker', () => ({
    GifPicker: (props: GifPickerProps<DmGif>) => {
        pickerProps.current = props;
        return createElement(
            'div',
            null,
            props.result.data.map((item) =>
                createElement('button', { key: item.id, type: 'button', onClick: () => props.onSelect(item) }, item.id),
            ),
        );
    },
}));

vi.mock('#/services/fetchDmGifs.js', () => ({ fetchDmGifs: vi.fn() }));

vi.mock('@dimensiondev/orb-chat', async (importOriginal) => ({
    ...(await importOriginal<typeof OrbChat>()),
    createDmGifDraft: (url: string, width?: number, height?: number) => ({ id: 'draft', url, width, height }),
}));

function createGif(id: string): DmGif {
    return {
        id,
        url: `https://media.example/${id}.gif`,
        preview: `https://media.example/${id}-preview.gif`,
        width: 240,
        height: 160,
    };
}

function renderPicker(onSelect = vi.fn()) {
    render(createElement(DmGifPicker, { open: true, onClose: vi.fn(), onSelect }));
    return onSelect;
}

afterEach(() => {
    cleanup();
    pickerProps.current = null;
    vi.clearAllMocks();
});

describe('DmGifPicker', () => {
    beforeEach(() => {
        vi.mocked(fetchDmGifs).mockResolvedValue({ data: [createGif('a'), createGif('b')], nextOffset: 2 });
    });

    test('lists the fetched GIFs and keeps paging available', async () => {
        renderPicker();

        await waitFor(() => expect(screen.getByRole('button', { name: 'a' })).toBeTruthy());
        expect(fetchDmGifs).toHaveBeenCalledWith('', expect.objectContaining({ offset: 0 }));
        expect(pickerProps.current?.result.hasNextPage).toBe(true);
    });

    test('asks for the anchored form factor, not a modal centered in the iframe', () => {
        renderPicker();

        expect(pickerProps.current?.variant).toBe('anchored');
    });

    test('forwards the composer trigger nodes so they do not read as clicks outside', () => {
        const trigger = { current: null };
        render(
            createElement(DmGifPicker, {
                open: true,
                anchorTriggerRef: [trigger],
                onClose: vi.fn(),
                onSelect: vi.fn(),
            }),
        );

        expect(pickerProps.current?.anchorTriggerRef).toEqual([trigger]);
    });

    test('turns a pick into a GIF attachment draft with the original url and dimensions', async () => {
        const onSelect = renderPicker();

        await waitFor(() => expect(screen.getByRole('button', { name: 'a' })).toBeTruthy());
        fireEvent.click(screen.getByRole('button', { name: 'a' }));

        expect(onSelect).toHaveBeenCalledWith(
            expect.objectContaining({ url: 'https://media.example/a.gif', width: 240, height: 160 }),
        );
    });

    test('re-queries with the typed keyword', async () => {
        renderPicker();

        await waitFor(() => expect(screen.getByRole('button', { name: 'a' })).toBeTruthy());
        pickerProps.current?.onQueryChange('cat');

        await waitFor(() => expect(fetchDmGifs).toHaveBeenCalledWith('cat', expect.objectContaining({ offset: 0 })));
    });

    test('surfaces a failed load as the retryable error state', async () => {
        vi.mocked(fetchDmGifs).mockRejectedValue(new Error('nope'));
        renderPicker();

        await waitFor(() => expect(pickerProps.current?.errorText).toBe('GIFs could not be loaded'));
        expect(pickerProps.current?.onRetry).toBeTypeOf('function');
    });
});
