/// @vitest-environment jsdom

import { MediaSource } from '@dimensiondev/enums';
import type { GifPickerProps } from '@dimensiondev/ui/GifPicker';
import { cleanup, render, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createTestQueryClient } from '@tests/fixtures/queryClient.js';

import { KlipyGifPicker } from '#/components/Gif/KlipyGifPicker.js';
import { fetchKlipyGifs } from '#/services/fetchKlipyGifs.js';
import type { PickedGif } from '#/types/gif.js';

const { pickerProps, recentsState } = vi.hoisted(() => ({
    pickerProps: { current: null as GifPickerProps<PickedGif> | null },
    recentsState: { addRecentGif: vi.fn() },
}));

vi.mock('@dimensiondev/ui/GifPicker', () => ({
    GifPicker: (props: GifPickerProps<PickedGif>) => {
        pickerProps.current = props;
        return null;
    },
}));

vi.mock('#/services/fetchKlipyGifs.js', () => ({ fetchKlipyGifs: vi.fn() }));

vi.mock('#/store/useRecentGifsStore.js', () => ({
    useRecentGifsStore: () => ({ recentGifs: [], addRecentGif: recentsState.addRecentGif }),
}));

function createGif(id: string): PickedGif {
    return {
        id,
        title: `gif ${id}`,
        source: MediaSource.Klipy,
        images: {
            original: { url: `https://media.example/${id}.gif`, width: 480, height: 270, size: '2048' },
            preview_gif: { url: `https://media.example/${id}-tiny.gif`, width: 200, height: 113 },
        },
    };
}

function renderPicker(onSelected: (gif: PickedGif) => boolean) {
    const client = createTestQueryClient();
    render(
        createElement(
            QueryClientProvider,
            { client },
            createElement(KlipyGifPicker, { open: true, onClose: vi.fn(), onSelected }) as ReactNode,
        ),
    );
}

afterEach(() => {
    cleanup();
    pickerProps.current = null;
    vi.clearAllMocks();
});

describe('KlipyGifPicker', () => {
    beforeEach(() => {
        vi.mocked(fetchKlipyGifs).mockResolvedValue({ data: [createGif('a')], cursor: 'next-cursor' });
    });

    test('forwards the query abort signal to the provider request', async () => {
        renderPicker(() => true);

        await waitFor(() => expect(fetchKlipyGifs).toHaveBeenCalled());
        expect(vi.mocked(fetchKlipyGifs).mock.calls[0][0].signal).toBeInstanceOf(AbortSignal);
    });

    test('records a recent only for a GIF that was actually attached', async () => {
        renderPicker(() => true);

        await waitFor(() => expect(pickerProps.current?.result.data).toHaveLength(1));
        pickerProps.current?.onSelect(pickerProps.current.result.data[0]);

        expect(recentsState.addRecentGif).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    });

    test('does not record a pick the composer rejected, e.g. for its size', async () => {
        renderPicker(() => false);

        await waitFor(() => expect(pickerProps.current?.result.data).toHaveLength(1));
        pickerProps.current?.onSelect(pickerProps.current.result.data[0]);

        expect(recentsState.addRecentGif).not.toHaveBeenCalled();
    });

    test('queries the active category term until the viewer types', async () => {
        renderPicker(() => true);

        await waitFor(() => expect(fetchKlipyGifs).toHaveBeenCalled());
        // Trending is the default pill and hits the featured listing, not a search.
        expect(vi.mocked(fetchKlipyGifs).mock.calls[0][0].q).toBeUndefined();

        pickerProps.current?.onCategoryChange?.('love');
        await waitFor(() => expect(vi.mocked(fetchKlipyGifs).mock.calls.at(-1)?.[0].q).toBe('love'));
    });
});
