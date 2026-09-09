/// @vitest-environment jsdom

import { MediaSource, Source } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ComposeGifPicker } from '#/components/Gif/ComposeGifPicker.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import type { MediaObject } from '#/types/compose.js';
import type { PickedGif } from '#/types/gif.js';

const { composeState, pickerState } = vi.hoisted(() => ({
    composeState: {
        // Filled in by beforeEach; enum members are not available this early.
        availableSources: [] as string[],
        maxImageCount: 4,
        maxGifSize: 10_000_000,
        updateImages: vi.fn(),
    },
    pickerState: { onSelected: null as ((gif: PickedGif) => boolean) | null, provider: '' },
}));

function createPickerStub(provider: string) {
    return ({ onSelected }: { onSelected: (gif: PickedGif) => boolean }) => {
        pickerState.onSelected = onSelected;
        pickerState.provider = provider;
        return createElement('div', { 'data-testid': 'gif-picker' }, provider);
    };
}

vi.mock('#/components/Gif/KlipyGifPicker.js', () => ({ KlipyGifPicker: createPickerStub('klipy') }));
vi.mock('#/components/Gif/GiphyGifPicker.js', () => ({ GiphyGifPicker: createPickerStub('giphy') }));
vi.mock('@lingui/react/macro', () => createLinguiMacroMock());
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueErrorMessage: vi.fn() }));
vi.mock('#/helpers/getCurrentPostImageLimits.js', () => ({
    getCurrentPostImageLimits: () => composeState.maxImageCount,
}));
vi.mock('#/helpers/getPostLimitation.js', () => ({ getPostGifSizeLimit: () => composeState.maxGifSize }));
vi.mock('#/hooks/useCompositePost.js', () => ({
    useCompositePost: () => ({ availableSources: composeState.availableSources }),
}));
vi.mock('#/store/useComposeStore.js', () => ({
    useComposeStateStore: () => ({ type: 'compose', updateImages: composeState.updateImages }),
}));

function createGif(size: string): PickedGif {
    return {
        id: 'gif-1',
        title: 'a chatty cat',
        source: MediaSource.Giphy,
        images: {
            original: { url: 'https://media.example/original.gif', width: 480, height: 270, size },
            preview_gif: { url: 'https://media.example/tiny.gif', width: 200, height: 113 },
        },
    };
}

function renderPicker(onClose = vi.fn()) {
    render(createElement(ComposeGifPicker, { open: true, onClose }));
    return onClose;
}

afterEach(cleanup);

describe('ComposeGifPicker', () => {
    beforeEach(() => {
        composeState.availableSources = [Source.Farcaster];
        composeState.maxImageCount = 4;
        composeState.maxGifSize = 10_000_000;
        vi.clearAllMocks();
    });

    test('serves Bluesky posts from KLIPY, whose urls the Bluesky embed understands', () => {
        composeState.availableSources = [Source.Bsky];
        renderPicker();

        expect(screen.getByTestId('gif-picker').textContent).toBe('klipy');
    });

    test('serves every other target from GIPHY', () => {
        renderPicker();

        expect(screen.getByTestId('gif-picker').textContent).toBe('giphy');
    });

    test('attaches the pick, reports success and closes the picker', () => {
        const onClose = renderPicker();

        expect(pickerState.onSelected?.(createGif('2048'))).toBe(true);

        expect(composeState.updateImages).toHaveBeenCalledOnce();
        const update = composeState.updateImages.mock.calls[0][0] as (images: MediaObject[]) => MediaObject[];
        expect(update([]).at(-1)).toMatchObject({ id: 'gif-1', width: 480, height: 270 });
        expect(onClose).toHaveBeenCalledOnce();
    });

    test('rejects a GIF over the target platform size limit instead of attaching it', () => {
        composeState.maxGifSize = 1000;
        const onClose = renderPicker();

        // Reporting the rejection is what keeps it out of the caller's recents.
        expect(pickerState.onSelected?.(createGif('2048'))).toBe(false);

        expect(enqueueErrorMessage).toHaveBeenCalledOnce();
        expect(composeState.updateImages).not.toHaveBeenCalled();
        // The picker stays open so another GIF can be chosen.
        expect(onClose).not.toHaveBeenCalled();
    });

    test('keeps the attachment list within the post image limit', () => {
        composeState.maxImageCount = 1;
        renderPicker();

        pickerState.onSelected?.(createGif('2048'));

        const update = composeState.updateImages.mock.calls[0][0] as (images: MediaObject[]) => MediaObject[];
        const existing = [{ id: 'existing' } as MediaObject];
        expect(update(existing)).toBe(existing);
    });
});
