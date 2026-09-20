'use client';

import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { memo, type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface ComposeActionPopoverAnchor {
    key: string;
    /** The pill the panel is left-aligned with. */
    element: HTMLElement;
    /** Fixed panel width for this action; only the height is measured. */
    width: number;
}

interface ComposeActionPopoverProps {
    /** The positioned row the pills live in; the panel floats above it and never leaves its horizontal bounds. */
    containerRef: RefObject<HTMLElement | null>;
    anchor: ComposeActionPopoverAnchor | null;
    onClose: () => void;
    children: ReactNode;
}

const MORPH_TRANSITION = { type: 'spring', stiffness: 520, damping: 42, mass: 0.9 } as const;
const FADE_TRANSITION = { duration: 0.16, ease: 'easeOut' } as const;
const INSTANT_TRANSITION = { duration: 0 } as const;

function resolveLeft(container: HTMLElement | null, anchor: ComposeActionPopoverAnchor) {
    if (!container) return 0;
    const offset = anchor.element.getBoundingClientRect().left - container.getBoundingClientRect().left;
    return Math.max(0, Math.min(offset, container.clientWidth - anchor.width));
}

/**
 * One floating panel shared by every compose action on desktop. Switching the
 * anchor while it is open morphs position and size instead of swapping panels.
 */
export const ComposeActionPopover = memo(function ComposeActionPopover({
    containerRef,
    anchor,
    onClose,
    children,
}: ComposeActionPopoverProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const reducedMotion = useReducedMotion();
    const open = anchor !== null;

    // The content node only exists while open, so the observer is (re)bound on every open rather
    // than once at mount. Layout effect: the first measurement lands before paint, so a switch
    // never paints a frame of new content clipped to the old height.
    const [height, setHeight] = useState(0);
    useLayoutEffect(() => {
        const node = contentRef.current;
        if (!open || !node) return;
        const update = () => setHeight(node.offsetHeight);
        update();
        const observer = new ResizeObserver(update);
        observer.observe(node);
        return () => {
            observer.disconnect();
            setHeight(0);
        };
    }, [open]);

    // Re-run the render-time left computation when the modal is resized.
    const [, setResizeTick] = useState(0);
    useEffect(() => {
        if (!open) return;
        const update = () => setResizeTick((tick) => tick + 1);
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, [open]);

    useEffect(() => {
        if (!anchor) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [anchor, onClose]);

    // Pills live inside the container, so clicking another one toggles instead of closing.
    useOnClickOutside([panelRef, containerRef], () => {
        if (anchor) onClose();
    });

    const left = anchor ? resolveLeft(containerRef.current, anchor) : 0;
    const morph = reducedMotion ? INSTANT_TRANSITION : MORPH_TRANSITION;
    const fade = reducedMotion ? INSTANT_TRANSITION : FADE_TRANSITION;

    return (
        <AnimatePresence>
            {anchor ? (
                <motion.div
                    ref={panelRef}
                    role="dialog"
                    className="absolute bottom-full z-10 mb-3 overflow-hidden rounded-lg bg-lightBottom text-medium shadow-popover dark:border dark:border-line dark:bg-darkBottom dark:shadow-none"
                    initial={{ opacity: 0, y: 4, left, width: anchor.width }}
                    // Height stays natural until the first measurement lands.
                    animate={{ opacity: 1, y: 0, left, width: anchor.width, ...(height ? { height } : {}) }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ ...morph, opacity: fade, y: fade }}
                >
                    <div ref={contentRef} className="relative">
                        <AnimatePresence initial={false} mode="popLayout">
                            <motion.div
                                key={anchor.key}
                                style={{ width: anchor.width }}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={fade}
                            >
                                {children}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </motion.div>
            ) : null}
        </AnimatePresence>
    );
});
