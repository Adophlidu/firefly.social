import type { AnimationEvent, PointerEvent } from 'react';

/**
 * Handlers that drive the one-shot hover motion of an animated icon (QuickActionIcon,
 * AccountIcon) inside a clickable row: the `data-icon-playing` flag goes on the row at pointer
 * enter and comes off when the glyph's animation ends, never at pointer leave, so a quick pass
 * over the row still lets every glyph finish its move. Touch gets no motion.
 */
export function iconPlayingHandlers<T extends HTMLElement>(iconClass: string) {
    return {
        onPointerEnter: (event: PointerEvent<T>) => {
            if (event.pointerType === 'touch') return;
            if (!event.currentTarget.querySelector(`.${iconClass}`)) return;
            event.currentTarget.setAttribute('data-icon-playing', '');
        },
        onAnimationEnd: (event: AnimationEvent<T>) => {
            if (!(event.target instanceof Element) || !event.target.closest(`.${iconClass}`)) return;
            event.currentTarget.removeAttribute('data-icon-playing');
        },
    };
}
