/// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { useMediaViewerStore } from '#/store/useMediaViewerStore.js';

describe('useMediaViewerStore', () => {
    beforeEach(() => {
        useMediaViewerStore.setState({ isOpen: false, url: '', title: '', width: 40, refreshKey: 0 });
    });

    it('opens with the given url, falling back to the url as title', () => {
        useMediaViewerStore.getState().open({ url: 'https://sb-1uw01wtihd93.vercel.run' });
        expect(useMediaViewerStore.getState()).toMatchObject({
            isOpen: true,
            url: 'https://sb-1uw01wtihd93.vercel.run',
            title: 'https://sb-1uw01wtihd93.vercel.run',
        });

        useMediaViewerStore.getState().open({ url: 'https://sb-2.vercel.run', title: 'Landing page' });
        expect(useMediaViewerStore.getState().title).toBe('Landing page');
    });

    it('keeps url and title on close so the panel can animate out', () => {
        useMediaViewerStore.getState().open({ url: 'https://sb-1uw01wtihd93.vercel.run' });
        useMediaViewerStore.getState().close();
        expect(useMediaViewerStore.getState()).toMatchObject({
            isOpen: false,
            url: 'https://sb-1uw01wtihd93.vercel.run',
            title: 'https://sb-1uw01wtihd93.vercel.run',
        });
    });

    it('clears url and title after leave, unless already reopened', () => {
        useMediaViewerStore.getState().open({ url: 'https://sb-1uw01wtihd93.vercel.run' });
        useMediaViewerStore.getState().close();
        useMediaViewerStore.getState().clear();
        expect(useMediaViewerStore.getState()).toMatchObject({ isOpen: false, url: '', title: '' });

        useMediaViewerStore.getState().open({ url: 'https://sb-2.vercel.run', title: 'Landing page' });
        useMediaViewerStore.getState().clear();
        expect(useMediaViewerStore.getState()).toMatchObject({
            isOpen: true,
            url: 'https://sb-2.vercel.run',
            title: 'Landing page',
        });
    });

    it('clamps width to the [20, 70] percent range', () => {
        useMediaViewerStore.getState().setWidth(5);
        expect(useMediaViewerStore.getState().width).toBe(20);

        useMediaViewerStore.getState().setWidth(95);
        expect(useMediaViewerStore.getState().width).toBe(70);

        useMediaViewerStore.getState().setWidth(55);
        expect(useMediaViewerStore.getState().width).toBe(55);
    });

    it('bumps refreshKey on refresh', () => {
        expect(useMediaViewerStore.getState().refreshKey).toBe(0);
        useMediaViewerStore.getState().refresh();
        expect(useMediaViewerStore.getState().refreshKey).toBe(1);
    });
});
