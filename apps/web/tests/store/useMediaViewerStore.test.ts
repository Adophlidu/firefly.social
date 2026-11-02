/// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import {
    clampMediaViewerWidth,
    mediaViewerWidthAfterDelta,
    mergeMediaViewerEntries,
    useMediaViewerStore,
} from '#/store/useMediaViewerStore.js';

describe('mergeMediaViewerEntries', () => {
    it('appends unseen urls and updates titles of existing ones', () => {
        expect(
            mergeMediaViewerEntries(
                [{ url: 'https://sb-1.vercel.run', title: 'One' }],
                [
                    { url: 'https://sb-1.vercel.run', title: 'One renamed' },
                    { url: 'https://sb-2.vercel.run', title: 'Two' },
                ],
            ),
        ).toEqual([
            { url: 'https://sb-1.vercel.run', title: 'One renamed' },
            { url: 'https://sb-2.vercel.run', title: 'Two' },
        ]);
    });
});

describe('useMediaViewerStore', () => {
    beforeEach(() => {
        useMediaViewerStore.setState({ isOpen: false, url: '', title: '', entries: [], width: 40, refreshKey: 0 });
    });

    it('opens with the given url, falling back to the url as title', () => {
        useMediaViewerStore.getState().open({ url: 'https://sb-1uw01wtihd93.vercel.run' });
        expect(useMediaViewerStore.getState()).toMatchObject({
            isOpen: true,
            url: 'https://sb-1uw01wtihd93.vercel.run',
            title: 'https://sb-1uw01wtihd93.vercel.run',
            entries: [{ url: 'https://sb-1uw01wtihd93.vercel.run', title: 'https://sb-1uw01wtihd93.vercel.run' }],
        });

        useMediaViewerStore.getState().open({ url: 'https://sb-2.vercel.run', title: 'Landing page' });
        expect(useMediaViewerStore.getState().title).toBe('Landing page');
        expect(useMediaViewerStore.getState().entries).toEqual([
            { url: 'https://sb-1uw01wtihd93.vercel.run', title: 'https://sb-1uw01wtihd93.vercel.run' },
            { url: 'https://sb-2.vercel.run', title: 'Landing page' },
        ]);
    });

    it('opens a saved offline copy and restores the flag when it is selected again', () => {
        useMediaViewerStore.getState().open({ url: 'https://sb-1.vercel.run/a.html', offline: true });
        expect(useMediaViewerStore.getState().offline).toBe(true);
        useMediaViewerStore.getState().open({ url: 'https://sb-2.vercel.run' });
        expect(useMediaViewerStore.getState().offline).toBe(false);
        useMediaViewerStore.getState().setEntries([
            { url: 'https://sb-1.vercel.run/a.html', title: 'a.html' },
            { url: 'https://sb-2.vercel.run', title: 'b' },
        ]);
        useMediaViewerStore.getState().select('https://sb-1.vercel.run/a.html');
        expect(useMediaViewerStore.getState().offline).toBe(true);
    });

    it('keeps url, title, and entries on close so the panel can animate out', () => {
        useMediaViewerStore.getState().open({ url: 'https://sb-1uw01wtihd93.vercel.run' });
        useMediaViewerStore.getState().close();
        expect(useMediaViewerStore.getState()).toMatchObject({
            isOpen: false,
            url: 'https://sb-1uw01wtihd93.vercel.run',
            title: 'https://sb-1uw01wtihd93.vercel.run',
            entries: [{ url: 'https://sb-1uw01wtihd93.vercel.run', title: 'https://sb-1uw01wtihd93.vercel.run' }],
        });
    });

    it('clears url, title, and entries after leave, unless already reopened', () => {
        useMediaViewerStore.getState().open({ url: 'https://sb-1uw01wtihd93.vercel.run' });
        useMediaViewerStore.getState().close();
        useMediaViewerStore.getState().clear();
        expect(useMediaViewerStore.getState()).toMatchObject({ isOpen: false, url: '', title: '', entries: [] });

        useMediaViewerStore.getState().open({ url: 'https://sb-2.vercel.run', title: 'Landing page' });
        useMediaViewerStore.getState().clear();
        expect(useMediaViewerStore.getState()).toMatchObject({
            isOpen: true,
            url: 'https://sb-2.vercel.run',
            title: 'Landing page',
        });
    });

    it('selects a previous version without dropping the rest of the list', () => {
        useMediaViewerStore.getState().open({ url: 'https://sb-1.vercel.run', title: 'v1' });
        useMediaViewerStore.getState().open({ url: 'https://sb-2.vercel.run', title: 'v2' });
        useMediaViewerStore.getState().select('https://sb-1.vercel.run');
        expect(useMediaViewerStore.getState()).toMatchObject({
            isOpen: true,
            url: 'https://sb-1.vercel.run',
            title: 'v1',
            entries: [
                { url: 'https://sb-1.vercel.run', title: 'v1' },
                { url: 'https://sb-2.vercel.run', title: 'v2' },
            ],
        });
    });

    it('replaces the version list from the thread and closes when it becomes empty', () => {
        useMediaViewerStore.getState().open({ url: 'https://sb-1.vercel.run', title: 'v1' });
        useMediaViewerStore.getState().setEntries([
            { url: 'https://sb-1.vercel.run', title: 'v1' },
            { url: 'https://sb-2.vercel.run', title: 'v2' },
        ]);
        expect(useMediaViewerStore.getState().entries).toHaveLength(2);

        useMediaViewerStore.getState().setEntries([]);
        expect(useMediaViewerStore.getState()).toMatchObject({ isOpen: false, entries: [] });
    });

    it('carries a chat attachment kind and drops it for a sandbox preview', () => {
        const store = useMediaViewerStore.getState();
        store.open({ url: 'blob:https://firefly.social/1', title: 'notes.md', fileKind: 'markdown' });
        expect(useMediaViewerStore.getState()).toMatchObject({
            url: 'blob:https://firefly.social/1',
            fileKind: 'markdown',
        });

        store.open({ url: 'https://sb-1.vercel.run', title: 'Page' });
        expect(useMediaViewerStore.getState().fileKind).toBeUndefined();

        store.select('blob:https://firefly.social/1');
        expect(useMediaViewerStore.getState()).toMatchObject({ title: 'notes.md', fileKind: 'markdown' });
    });

    it('reset clears the viewer immediately', () => {
        useMediaViewerStore.getState().open({ url: 'https://sb-1.vercel.run', title: 'v1' });
        useMediaViewerStore.getState().reset();
        expect(useMediaViewerStore.getState()).toMatchObject({ isOpen: false, url: '', title: '', entries: [] });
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

describe('clampMediaViewerWidth', () => {
    it('clamps width to the [20, 70] percent range', () => {
        expect(clampMediaViewerWidth(5)).toBe(20);
        expect(clampMediaViewerWidth(95)).toBe(70);
        expect(clampMediaViewerWidth(55)).toBe(55);
    });
});

describe('mediaViewerWidthAfterDelta', () => {
    it('grows the right pane when the pointer moves left', () => {
        expect(mediaViewerWidthAfterDelta(40, -100, 1000)).toBe(50);
        expect(mediaViewerWidthAfterDelta(40, 100, 1000)).toBe(30);
    });

    it('ignores a missing parent width and still clamps', () => {
        expect(mediaViewerWidthAfterDelta(40, -100, 0)).toBe(40);
        expect(mediaViewerWidthAfterDelta(5, 0, 0)).toBe(20);
    });
});
