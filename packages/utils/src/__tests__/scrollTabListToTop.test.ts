import { afterEach, describe, expect, it, vi } from 'vitest';

import { handleTabReselect, scrollTabListToTop } from '../scrollTabListToTop';

interface FakeElement {
    parentElement: FakeElement | null;
    scrollHeight: number;
    clientHeight: number;
    overflowY: string;
    scrollTo: ReturnType<typeof vi.fn>;
}

function fakeElement(parent: FakeElement | null, overrides: Partial<FakeElement> = {}): FakeElement {
    return {
        parentElement: parent,
        scrollHeight: 100,
        clientHeight: 100,
        overflowY: 'visible',
        scrollTo: vi.fn(),
        ...overrides,
    };
}

function setup() {
    const body = fakeElement(null);
    const windowScrollTo = vi.fn();
    vi.stubGlobal('document', { body, documentElement: fakeElement(null) });
    vi.stubGlobal('window', { scrollTo: windowScrollTo });
    vi.stubGlobal('getComputedStyle', (element: FakeElement) => ({ overflowY: element.overflowY }));
    return { body, windowScrollTo };
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('scrollTabListToTop', () => {
    it('scrolls the window when no ancestor scrolls vertically', () => {
        const { body, windowScrollTo } = setup();
        // A horizontal tab strip computes overflow-y to auto but has nothing to scroll.
        const strip = fakeElement(fakeElement(body), { overflowY: 'auto' });
        const tab = fakeElement(strip);

        scrollTabListToTop(tab as unknown as Element);

        expect(strip.scrollTo).not.toHaveBeenCalled();
        expect(windowScrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
    });

    it('scrolls the nearest scrollable ancestor instead of the window', () => {
        const { body, windowScrollTo } = setup();
        const outer = fakeElement(body, { overflowY: 'auto', scrollHeight: 900, clientHeight: 400 });
        const panel = fakeElement(outer, { overflowY: 'scroll', scrollHeight: 800, clientHeight: 300 });
        const tab = fakeElement(fakeElement(panel));

        scrollTabListToTop(tab as unknown as Element);

        expect(panel.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
        expect(outer.scrollTo).not.toHaveBeenCalled();
        expect(windowScrollTo).not.toHaveBeenCalled();
    });

    it('skips tall ancestors whose overflow is visible', () => {
        const { body, windowScrollTo } = setup();
        const tall = fakeElement(body, { scrollHeight: 900, clientHeight: 400 });

        scrollTabListToTop(fakeElement(tall) as unknown as Element);

        expect(tall.scrollTo).not.toHaveBeenCalled();
        expect(windowScrollTo).toHaveBeenCalledOnce();
    });

    it('falls back to the window without a tab element', () => {
        const { windowScrollTo } = setup();
        scrollTabListToTop(null);
        expect(windowScrollTo).toHaveBeenCalledOnce();
    });
});

describe('handleTabReselect', () => {
    function clickEvent(overrides: Record<string, unknown> = {}) {
        return {
            button: 0,
            metaKey: false,
            ctrlKey: false,
            shiftKey: false,
            altKey: false,
            defaultPrevented: false,
            currentTarget: null,
            preventDefault: vi.fn(),
            ...overrides,
        };
    }

    it('cancels the navigation and runs onReselect', () => {
        setup();
        const event = clickEvent();
        const onReselect = vi.fn();

        handleTabReselect(event, onReselect);

        expect(event.preventDefault).toHaveBeenCalledOnce();
        expect(onReselect).toHaveBeenCalledOnce();
    });

    it('scrolls to the top without onReselect', () => {
        const { windowScrollTo } = setup();
        handleTabReselect(clickEvent());
        expect(windowScrollTo).toHaveBeenCalledOnce();
    });

    it('leaves modified clicks alone', () => {
        const { windowScrollTo } = setup();
        const event = clickEvent({ metaKey: true });

        handleTabReselect(event);

        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(windowScrollTo).not.toHaveBeenCalled();
    });
});
