'use client';

import '#/Tooltip.css';
import '#/EntityHoverCard.css';

import { useMounted } from '@dimensiondev/hooks/useMounted';
import { cn } from '@dimensiondev/utils/cn';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import TippyComponent, { type TippyProps } from '@tippyjs/react';
import { type ForwardRefExoticComponent, memo } from 'react';

import { entityHoverDelays, entityHoverSession } from '#/entityHover.js';

const Tippy = TippyComponent as unknown as ForwardRefExoticComponent<TippyProps>;
const IS_MOBILE_DEVICE = getMobileDevice() !== 'unknown';

const scrollHiders = new WeakMap<object, () => void>();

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
    if (!isMounted || IS_MOBILE_DEVICE || !children) return children ?? null;

    return (
        <Tippy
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
                onOpen?.();
                // Tippy reads `delay` after this hook returns. Write it last so a
                // content update inside `onOpen` cannot reset the warm delay, and
                // so we don't `setProps` (that rebinds the listeners mid-event).
                instance.props.delay = entityHoverDelays(entityHoverSession.isWarm(Date.now()));
            }}
            onShow={(instance) => {
                const hide = () => instance.hide();
                scrollHiders.set(instance, hide);
                document.addEventListener('scroll', hide, true);
                entityHoverSession.show(instance);
                onShow?.(instance);
            }}
            onHidden={(instance) => {
                const hide = scrollHiders.get(instance);
                if (hide) document.removeEventListener('scroll', hide, true);
                scrollHiders.delete(instance);
                entityHoverSession.hide(instance, Date.now());
                onHidden?.(instance);
            }}
            content={content}
        >
            {children}
        </Tippy>
    );
});
