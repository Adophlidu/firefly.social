'use client';

import '#/Tooltip.css';
import '#/EntityHoverCard.css';

import { useMounted } from '@dimensiondev/hooks/useMounted';
import { cn } from '@dimensiondev/utils/cn';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import type { TippyProps } from '@tippyjs/react';
import { memo, useState } from 'react';

import { entityHoverDelays, entityHoverSession, pointerIntent, wheelScrollsInside } from '#/entityHover.js';
import { LazyTippy } from '#/LazyTippy.js';

const IS_MOBILE_DEVICE = getMobileDevice() !== 'unknown';

const cleanups = new WeakMap<object, () => void>();
// Hover triggers that fired without the pointer moving since the trigger mounted.
const unintended = new WeakSet<object>();

if (typeof window !== 'undefined') {
    window.addEventListener(
        'pointermove',
        (event) => pointerIntent.move(performance.now(), event.movementX, event.movementY),
        { capture: true, passive: true },
    );
}

/** Opaque surface for a CardSurface-based card shown in a hover card: its own bg-lightBg is translucent in dark mode and its border-line is too faint without a shadow. */
export const ENTITY_HOVER_CARD_CLASS = 'border-secondaryLine bg-primaryBottom my-0';

export interface EntityHoverCardProps extends TippyProps {
    /** Fired when the pointer enters the trigger, before the card is shown. */
    onOpen?: () => void;
}

export const EntityHoverCard = memo(function EntityHoverCard({
    children,
    content,
    onOpen,
    className,
    onTrigger,
    onShow,
    onHidden,
    popperOptions,
    ...rest
}: EntityHoverCardProps) {
    const isMounted = useMounted();
    const [mountedAt] = useState(() => performance.now());
    if (!isMounted || IS_MOBILE_DEVICE || !children) return children ?? null;

    return (
        <LazyTippy
            placement="bottom-start"
            maxWidth={360}
            // Before `rest` so a badge inside another card can pass interactive={false}.
            interactive
            {...rest}
            appendTo={() => document.body}
            arrow={false}
            interactiveBorder={20}
            offset={[0, 8]}
            duration={[150, 100]}
            animation="entity-hover"
            trigger="mouseenter"
            hideOnClick
            delay={entityHoverDelays(false)}
            popperOptions={{ ...popperOptions, strategy: 'fixed' }}
            className={cn('tippy-card', className)}
            onTrigger={(instance, event) => {
                onTrigger?.(instance, event);
                // A page switch can put a fresh trigger under a still cursor; only a real move opens it.
                if (event.type === 'mouseenter' && !pointerIntent.movedSince(mountedAt)) {
                    unintended.add(instance);
                    return;
                }
                unintended.delete(instance);
                onOpen?.();
                // Tippy reads `delay` after this hook returns. Write it last so a
                // content update inside `onOpen` cannot reset the warm delay, and
                // so we don't `setProps` (that rebinds the listeners mid-event).
                instance.props.delay = entityHoverDelays(entityHoverSession.isWarm(Date.now()));
            }}
            onShow={(instance) => {
                if (unintended.has(instance)) return false;
                // Re-showing during the hide animation fires onShow without onHidden in between.
                cleanups.get(instance)?.();
                const { popper } = instance;
                // Page scroll moves the trigger away, so close; a list scrolling inside the card does not.
                const onScroll = (event: Event) => {
                    if (event.target instanceof Node && popper.contains(event.target)) return;
                    instance.hide();
                };
                // While the pointer is on the card the wheel belongs to it and never scrolls the page.
                const onWheel = (event: WheelEvent) => {
                    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
                    const target = event.target instanceof HTMLElement ? event.target : null;
                    if (!wheelScrollsInside(target, popper, event.deltaY, (node) => getComputedStyle(node).overflowY)) {
                        event.preventDefault();
                    }
                };
                document.addEventListener('scroll', onScroll, true);
                popper.addEventListener('wheel', onWheel, { passive: false });
                cleanups.set(instance, () => {
                    document.removeEventListener('scroll', onScroll, true);
                    popper.removeEventListener('wheel', onWheel);
                });
                entityHoverSession.show(instance);
                onShow?.(instance);
            }}
            onHidden={(instance) => {
                cleanups.get(instance)?.();
                cleanups.delete(instance);
                entityHoverSession.hide(instance, Date.now());
                onHidden?.(instance);
            }}
            content={content}
        >
            {children}
        </LazyTippy>
    );
});
