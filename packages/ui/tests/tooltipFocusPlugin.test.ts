import { describe, expect, it, vi } from 'vitest';

import { tooltipFocusPlugin } from '#/tooltipFocusPlugin.js';

class FakeElement extends EventTarget {
    focusVisible = false;
    children: FakeElement[] = [];
    constructor(readonly ownerDocument: FakeDocument) {
        super();
    }
    matches(selector: string) {
        return selector === ':focus-visible' && this.focusVisible;
    }
    contains(other: unknown): boolean {
        return other === this || this.children.some((child) => child.contains(other));
    }
}

class FakeDocument extends EventTarget {
    activeElement: FakeElement | null = null;
}

function focusEvent(type: 'focusin' | 'focusout', relatedTarget: FakeElement | null = null) {
    return Object.assign(new Event(type), { relatedTarget });
}

function setup({ interactive = false }: { interactive?: boolean } = {}) {
    const doc = new FakeDocument();
    const reference = new FakeElement(doc);
    const button = new FakeElement(doc);
    reference.children.push(button);
    const popper = new FakeElement(doc);
    const popperButton = new FakeElement(doc);
    popper.children.push(popperButton);

    const instance = { reference, popper, props: { interactive }, show: vi.fn(), hide: vi.fn() };
    const hooks = tooltipFocusPlugin.fn(instance as never);
    instance.show.mockImplementation(() => hooks.onShow?.(instance as never));
    instance.hide.mockImplementation(() => hooks.onHide?.(instance as never));
    return { doc, reference, button, popper, popperButton, instance, hooks };
}

describe('tooltipFocusPlugin', () => {
    it('shows on keyboard focus and hides when focus leaves', () => {
        const { reference, instance, hooks } = setup();
        hooks.onCreate?.(instance as never);

        reference.focusVisible = true;
        reference.dispatchEvent(focusEvent('focusin'));
        expect(instance.show).toHaveBeenCalledTimes(1);

        reference.dispatchEvent(focusEvent('focusout'));
        expect(instance.hide).toHaveBeenCalledTimes(1);
    });

    it('ignores focus that is not focus-visible, such as a click or restored focus', () => {
        const { reference, instance, hooks } = setup();
        hooks.onCreate?.(instance as never);

        reference.dispatchEvent(focusEvent('focusin'));
        expect(instance.show).not.toHaveBeenCalled();
    });

    it('stays open while focus moves inside the reference', () => {
        const { reference, button, instance, hooks } = setup();
        hooks.onCreate?.(instance as never);

        reference.focusVisible = true;
        reference.dispatchEvent(focusEvent('focusin'));
        reference.dispatchEvent(focusEvent('focusout', button));
        expect(instance.hide).not.toHaveBeenCalled();
    });

    it('leaves a hover-opened tooltip alone on blur', () => {
        const { reference, instance, hooks } = setup();
        hooks.onCreate?.(instance as never);

        instance.show();
        reference.dispatchEvent(focusEvent('focusout'));
        expect(instance.hide).not.toHaveBeenCalled();
    });

    it('dismisses on Escape however it was opened', () => {
        const { doc, instance, hooks } = setup();
        hooks.onCreate?.(instance as never);

        instance.show();
        doc.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
        expect(instance.hide).toHaveBeenCalledTimes(1);

        doc.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
        expect(instance.hide).toHaveBeenCalledTimes(1);
    });

    it('shows at once when created after the focus already landed (LazyTippy)', () => {
        const { doc, button, instance, hooks } = setup();
        button.focusVisible = true;
        doc.activeElement = button;

        hooks.onCreate?.(instance as never);
        expect(instance.show).toHaveBeenCalledTimes(1);
    });

    it('keeps an interactive tooltip open while focus moves into the popper and hides when focus leaves', () => {
        const { reference, popper, popperButton, instance, hooks } = setup({ interactive: true });
        hooks.onCreate?.(instance as never);

        reference.focusVisible = true;
        reference.dispatchEvent(focusEvent('focusin'));
        reference.dispatchEvent(focusEvent('focusout', popperButton));
        expect(instance.hide).not.toHaveBeenCalled();

        popper.dispatchEvent(focusEvent('focusout', reference));
        expect(instance.hide).not.toHaveBeenCalled();

        popper.dispatchEvent(focusEvent('focusout'));
        expect(instance.hide).toHaveBeenCalledTimes(1);
    });

    it('hides a non-interactive tooltip when focus moves to the popper', () => {
        const { reference, popperButton, instance, hooks } = setup({ interactive: false });
        hooks.onCreate?.(instance as never);

        reference.focusVisible = true;
        reference.dispatchEvent(focusEvent('focusin'));
        reference.dispatchEvent(focusEvent('focusout', popperButton));
        expect(instance.hide).toHaveBeenCalledTimes(1);
    });
});
