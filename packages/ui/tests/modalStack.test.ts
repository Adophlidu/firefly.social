import { afterEach, describe, expect, it, vi } from 'vitest';

import { getTopModal, pushModal, subscribeModalStack } from '#/modalStack.js';

describe('modalStack', () => {
    const pops: Array<() => void> = [];

    function push(id: string) {
        const pop = pushModal(id);
        pops.push(pop);
        return pop;
    }

    afterEach(() => {
        for (const pop of pops.splice(0)) pop();
    });

    it('tracks the most recently opened modal as the top', () => {
        expect(getTopModal()).toBeUndefined();
        push('compose');
        const popGif = push('gif');
        expect(getTopModal()).toBe('gif');
        popGif();
        expect(getTopModal()).toBe('compose');
    });

    it('removes a modal closed from under the top without changing the top', () => {
        const popCompose = push('compose');
        push('schedule');
        popCompose();
        expect(getTopModal()).toBe('schedule');
    });

    it('ignores a second pop of the same modal', () => {
        push('compose');
        const popGif = push('gif');
        popGif();
        popGif();
        expect(getTopModal()).toBe('compose');
    });

    it('notifies subscribers on every change', () => {
        const listener = vi.fn();
        const unsubscribe = subscribeModalStack(listener);
        const pop = push('compose');
        pop();
        unsubscribe();
        push('gif');
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('locks body scroll only while any modal is open', () => {
        const scrollTo = vi.fn();
        vi.stubGlobal('document', { body: { style: {} } });
        vi.stubGlobal('window', {
            scrollY: 120,
            scrollTo,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        });

        const popCompose = push('compose');
        const popGif = push('gif');
        expect(document.body.style.position).toBe('fixed');
        popGif();
        expect(document.body.style.position).toBe('fixed');
        expect(scrollTo).not.toHaveBeenCalled();
        popCompose();
        expect(document.body.style.position).toBe('');
        expect(scrollTo).toHaveBeenCalledWith(0, 120);

        vi.unstubAllGlobals();
    });

    it('hides page scroll events while locked so window-scroll lists keep their rows', () => {
        const doc = { body: { style: {} } };
        const addEventListener = vi.fn();
        const removeEventListener = vi.fn();
        vi.stubGlobal('document', doc);
        vi.stubGlobal('window', { scrollY: 120, scrollTo: vi.fn(), addEventListener, removeEventListener });

        const pop = push('compose');
        expect(addEventListener).toHaveBeenCalledWith('scroll', expect.any(Function), true);
        const swallow = addEventListener.mock.calls[0]![1] as (event: Event) => void;

        const pageScroll = { target: doc, stopImmediatePropagation: vi.fn() };
        swallow(pageScroll as unknown as Event);
        expect(pageScroll.stopImmediatePropagation).toHaveBeenCalled();

        // Scrollable areas inside the modal keep their scroll events.
        const elementScroll = { target: {}, stopImmediatePropagation: vi.fn() };
        swallow(elementScroll as unknown as Event);
        expect(elementScroll.stopImmediatePropagation).not.toHaveBeenCalled();

        pop();
        expect(removeEventListener).toHaveBeenCalledWith('scroll', swallow, true);

        vi.unstubAllGlobals();
    });

    it('skips the body scroll lock when lockScroll is false', () => {
        vi.stubGlobal('document', { body: { style: {} } });
        vi.stubGlobal('window', {
            scrollY: 120,
            scrollTo: vi.fn(),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        });

        const pop = pushModal('ended', { lockScroll: false });
        expect(document.body.style.position).toBeUndefined();
        pop();
        expect(window.scrollTo).not.toHaveBeenCalled();

        vi.unstubAllGlobals();
    });
});
