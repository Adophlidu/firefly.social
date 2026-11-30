'use client';

import TippyComponent, { type TippyProps } from '@tippyjs/react';
import {
    cloneElement,
    type ForwardRefExoticComponent,
    isValidElement,
    type Ref,
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import { canArmLazily, replayTriggerType } from '#/lazyTippyTrigger.js';

// TippyComponent's inferred type differs depending on the consuming app's moduleResolution
// setting (bundler vs node here) -- cast to the concrete component type explicitly rather
// than deriving it from a `.default` property that only exists under some resolutions.
const Tippy = TippyComponent as unknown as ForwardRefExoticComponent<TippyProps>;

function assignRef<T>(ref: Ref<T> | undefined, value: T) {
    if (typeof ref === 'function') ref(value);
    else if (ref) ref.current = value;
}

/**
 * Tippy that mounts on the first hover or focus of its reference.
 *
 * @tippyjs/react portals into its own container as soon as it mounts, and React binds
 * ~140 delegated listeners to every portal container. Mounting late keeps rows that are
 * never hovered free of both.
 */
export function LazyTippy({ children, onCreate, ...props }: TippyProps) {
    const lazy = canArmLazily(props);
    const [armed, setArmed] = useState(false);
    const [node, setNode] = useState<Element | null>(null);
    const armEventRef = useRef<MouseEvent | null>(null);
    const childRef = isValidElement<{ ref?: Ref<Element> }>(children) ? children.props.ref : undefined;
    const setReference = useCallback(
        (element: Element | null) => {
            setNode(element);
            assignRef(childRef, element);
        },
        [childRef],
    );

    useEffect(() => {
        if (!lazy || armed || !node) return;

        const arm = (event: Event) => {
            if (event instanceof MouseEvent) armEventRef.current = event;
            setArmed(true);
        };
        node.addEventListener('mouseenter', arm);
        node.addEventListener('focusin', arm);
        return () => {
            node.removeEventListener('mouseenter', arm);
            node.removeEventListener('focusin', arm);
        };
    }, [lazy, armed, node]);

    if (!lazy) {
        return (
            <Tippy {...props} onCreate={onCreate}>
                {children}
            </Tippy>
        );
    }

    if (!isValidElement<{ ref?: Ref<Element> }>(children)) return children ?? null;

    // Same shape as @tippyjs/react's own output, so arming never remounts the child.
    return (
        <>
            {cloneElement(children, { ref: setReference })}
            {armed && node ? (
                <Tippy
                    {...props}
                    reference={node}
                    onCreate={(instance) => {
                        onCreate?.(instance);
                        // The pointer entered before tippy existed; replay it so delays and hooks run as usual.
                        const { reference } = instance;
                        const type = replayTriggerType(instance.props.trigger, {
                            hovering: reference.matches(':hover'),
                            focused: reference.contains(document.activeElement),
                        });
                        if (!type) return;
                        // Tippy feeds a mouse trigger to every open interactive tippy's border check, so the
                        // replay needs the real pointer position; at (0, 0) it would close an enclosing hover card.
                        const armEvent = armEventRef.current;
                        reference.dispatchEvent(
                            type === 'mouseenter'
                                ? new MouseEvent(type, {
                                      clientX: armEvent?.clientX,
                                      clientY: armEvent?.clientY,
                                      screenX: armEvent?.screenX,
                                      screenY: armEvent?.screenY,
                                  })
                                : new FocusEvent(type, { bubbles: type === 'focusin' }),
                        );
                    }}
                />
            ) : null}
        </>
    );
}
