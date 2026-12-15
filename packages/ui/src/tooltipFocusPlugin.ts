import type { TippyProps } from '@tippyjs/react';

// tippy.js is not a direct dependency; reach its types through @tippyjs/react.
type Plugin = NonNullable<TippyProps['plugins']>[number];
type Instance = Parameters<Plugin['fn']>[0];

function isFocusVisible(element: Element | null) {
    if (!element) return false;
    try {
        return element.matches(':focus-visible');
    } catch {
        return false;
    }
}

function isInteractiveProps(props: unknown) {
    return typeof props === 'object' && props !== null && 'interactive' in props && Boolean(props.interactive);
}

/**
 * Keyboard access for hover tooltips (WCAG 1.4.13): show while the reference holds keyboard
 * focus, hide on blur, and dismiss on Escape however it was opened.
 *
 * Unlike tippy's `focus` trigger it ignores focus that is not `:focus-visible`, so a click or
 * a modal restoring focus to its trigger does not leave the tooltip stuck open.
 */
export const tooltipFocusPlugin: Plugin = {
    name: 'tooltipFocus',
    fn(instance: Instance) {
        const { popper, reference } = instance;
        const doc = reference.ownerDocument;
        let shownByFocus = false;

        const showForFocus = (target: Element | null) => {
            if (!isFocusVisible(target)) return;
            shownByFocus = true;
            instance.show();
        };
        const onFocusIn = (event: Event) => showForFocus(event.target as Element | null);
        const onFocusOut = (event: Event) => {
            const next = (event as FocusEvent).relatedTarget as Node | null;
            if (next && (reference.contains(next) || (isInteractiveProps(instance.props) && popper.contains(next)))) {
                return;
            }
            if (!shownByFocus) return;
            shownByFocus = false;
            instance.hide();
        };
        const onKeyDown = (event: Event) => {
            if ((event as KeyboardEvent).key === 'Escape') instance.hide();
        };

        return {
            onCreate() {
                reference.addEventListener('focusin', onFocusIn);
                reference.addEventListener('focusout', onFocusOut);
                // LazyTippy creates the instance on the first focusin, after that event has passed.
                const active = doc.activeElement;
                if (active && reference.contains(active)) showForFocus(active);
            },
            onShow() {
                popper.addEventListener('focusout', onFocusOut);
                doc.addEventListener('keydown', onKeyDown);
            },
            onHide() {
                popper.removeEventListener('focusout', onFocusOut);
                doc.removeEventListener('keydown', onKeyDown);
                shownByFocus = false;
            },
            onDestroy() {
                reference.removeEventListener('focusin', onFocusIn);
                reference.removeEventListener('focusout', onFocusOut);
                popper.removeEventListener('focusout', onFocusOut);
                doc.removeEventListener('keydown', onKeyDown);
            },
        };
    },
};
