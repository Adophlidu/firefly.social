'use client';

import {
    type KeyboardEvent as ReactKeyboardEvent,
    type MouseEvent as ReactMouseEvent,
    type PointerEvent as ReactPointerEvent,
    useCallback,
    useEffect,
    useRef,
} from 'react';

import { DOCK_DRAG_THRESHOLD_PX, resolveDockCapsuleLeft, resolveDockDragBounds } from '#/helpers/resolveDockLayout.js';
import { useDockStore } from '#/store/useDockStore.js';

const KEYBOARD_STEP_PX = 32;

interface UseDockDragOptions {
    viewportWidth: number;
    sidebarRight: number;
    dockWidth: number;
    attachedRightWidth?: number;
}

interface ActiveDrag {
    pointerId: number;
    startClientX: number;
    startLeft: number;
    hasDragged: boolean;
    startedWithMouseButtons: boolean;
    captureTarget: HTMLElement | null;
}

function releasePointerCapture(drag: ActiveDrag | null) {
    if (!drag?.captureTarget) return;

    try {
        if (drag.captureTarget.hasPointerCapture?.(drag.pointerId)) {
            drag.captureTarget.releasePointerCapture(drag.pointerId);
        }
    } catch {
        // Ignore if the element detached or capture was already released.
    }
}

/**
 * Horizontal-only drag controller for the bottom-pinned Floating Dock capsule.
 * Attaches window pointer listeners on press so vertical cursor drift off the 56px capsule
 * never drops an in-progress horizontal drag, enforces the 5px click-vs-drag threshold,
 * clamps within `[sidebarRight + 16px, viewportWidth - 16px - dockWidth]`, and supports
 * keyboard nudging.
 */
export function useDockDrag({ viewportWidth, sidebarRight, dockWidth, attachedRightWidth = 0 }: UseDockDragOptions) {
    const dockX = useDockStore.use.dockX();
    const isDragging = useDockStore.use.isDragging();
    const setDockX = useDockStore.use.setDockX();
    const setIsDragging = useDockStore.use.setIsDragging();

    const left = resolveDockCapsuleLeft({ viewportWidth, sidebarRight, dockWidth, dockX, attachedRightWidth });
    const leftRef = useRef(left);
    leftRef.current = left;

    const boundsRef = useRef(resolveDockDragBounds(viewportWidth, sidebarRight, dockWidth, attachedRightWidth));
    boundsRef.current = resolveDockDragBounds(viewportWidth, sidebarRight, dockWidth, attachedRightWidth);

    const dragRef = useRef<ActiveDrag | null>(null);
    const cleanupListenersRef = useRef<(() => void) | null>(null);
    const suppressClickRef = useRef(false);
    const clearSuppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const detachWindowListeners = useCallback(() => {
        cleanupListenersRef.current?.();
        cleanupListenersRef.current = null;
    }, []);

    useEffect(
        () => () => {
            releasePointerCapture(dragRef.current);
            dragRef.current = null;
            detachWindowListeners();
            if (clearSuppressTimerRef.current) clearTimeout(clearSuppressTimerRef.current);
            setIsDragging(false);
        },
        [detachWindowListeners, setIsDragging],
    );

    const scheduleSuppressClear = useCallback(() => {
        if (clearSuppressTimerRef.current) clearTimeout(clearSuppressTimerRef.current);
        clearSuppressTimerRef.current = setTimeout(() => {
            suppressClickRef.current = false;
            clearSuppressTimerRef.current = null;
        }, 0);
    }, []);

    const shouldSuppressClick = useCallback(() => {
        if (!suppressClickRef.current) return false;
        suppressClickRef.current = false;
        if (clearSuppressTimerRef.current) {
            clearTimeout(clearSuppressTimerRef.current);
            clearSuppressTimerRef.current = null;
        }
        return true;
    }, []);

    const onPointerDown = useCallback(
        (event: ReactPointerEvent<HTMLElement>) => {
            if (event.button !== 0 || !event.isPrimary) return;

            const existingDrag = dragRef.current;
            if (existingDrag) {
                dragRef.current = null;
                releasePointerCapture(existingDrag);
                detachWindowListeners();
                if (existingDrag.hasDragged) setIsDragging(false);
            } else {
                detachWindowListeners();
            }

            suppressClickRef.current = false;
            if (clearSuppressTimerRef.current) {
                clearTimeout(clearSuppressTimerRef.current);
                clearSuppressTimerRef.current = null;
            }

            const captureTarget = event.currentTarget;
            dragRef.current = {
                pointerId: event.pointerId,
                startClientX: event.clientX,
                startLeft: leftRef.current,
                hasDragged: false,
                startedWithMouseButtons: event.pointerType === 'mouse' && event.buttons > 0,
                captureTarget,
            };

            const finishDrag = (drag: ActiveDrag) => {
                dragRef.current = null;
                releasePointerCapture(drag);
                detachWindowListeners();

                if (!drag.hasDragged) return;

                setIsDragging(false);
                suppressClickRef.current = true;
                scheduleSuppressClear();
            };

            const handleWindowPointerMove = (moveEvent: PointerEvent) => {
                const drag = dragRef.current;
                if (drag?.pointerId !== moveEvent.pointerId) return;

                if (drag.startedWithMouseButtons && moveEvent.pointerType === 'mouse' && moveEvent.buttons === 0) {
                    finishDrag(drag);
                    return;
                }

                const deltaX = moveEvent.clientX - drag.startClientX;
                if (!drag.hasDragged) {
                    if (Math.abs(deltaX) <= DOCK_DRAG_THRESHOLD_PX) return;
                    drag.hasDragged = true;
                    setIsDragging(true);

                    try {
                        drag.captureTarget?.setPointerCapture?.(moveEvent.pointerId);
                    } catch {
                        // Synthetic events or detached targets may reject pointer capture.
                    }
                }

                const { minX, maxX } = boundsRef.current;
                const nextLeft = Math.min(maxX, Math.max(minX, Math.round(drag.startLeft + deltaX)));
                setDockX(nextLeft);
            };

            const handleWindowPointerEnd = (endEvent: PointerEvent) => {
                const drag = dragRef.current;
                if (drag?.pointerId !== endEvent.pointerId) return;
                finishDrag(drag);
            };

            const handleLostPointerCapture = (captureEvent: PointerEvent) => {
                const drag = dragRef.current;
                if (drag?.pointerId !== captureEvent.pointerId) return;
                finishDrag(drag);
            };

            const handleWindowBlur = () => {
                const drag = dragRef.current;
                if (!drag) return;
                finishDrag(drag);
            };

            window.addEventListener('pointermove', handleWindowPointerMove);
            window.addEventListener('pointerup', handleWindowPointerEnd);
            window.addEventListener('pointercancel', handleWindowPointerEnd);
            window.addEventListener('blur', handleWindowBlur);
            captureTarget.addEventListener('lostpointercapture', handleLostPointerCapture);

            cleanupListenersRef.current = () => {
                window.removeEventListener('pointermove', handleWindowPointerMove);
                window.removeEventListener('pointerup', handleWindowPointerEnd);
                window.removeEventListener('pointercancel', handleWindowPointerEnd);
                window.removeEventListener('blur', handleWindowBlur);
                captureTarget.removeEventListener('lostpointercapture', handleLostPointerCapture);
            };
        },
        [detachWindowListeners, scheduleSuppressClear, setDockX, setIsDragging],
    );

    const onClickCapture = useCallback(
        (event: ReactMouseEvent<HTMLElement>) => {
            if (!shouldSuppressClick()) return;
            event.preventDefault();
            event.stopPropagation();
        },
        [shouldSuppressClick],
    );

    const handleKeyDown = useCallback(
        (event: ReactKeyboardEvent<HTMLElement>) => {
            const { minX, maxX } = boundsRef.current;
            let nextLeft: number | null = null;

            switch (event.key) {
                case 'ArrowLeft':
                    nextLeft = Math.max(minX, leftRef.current - KEYBOARD_STEP_PX);
                    break;
                case 'ArrowRight':
                    nextLeft = Math.min(maxX, leftRef.current + KEYBOARD_STEP_PX);
                    break;
                case 'Home':
                    nextLeft = minX;
                    break;
                case 'End':
                    nextLeft = maxX;
                    break;
                default:
                    return;
            }

            event.preventDefault();
            setDockX(nextLeft);
        },
        [setDockX],
    );

    return {
        left,
        isDragging,
        shouldSuppressClick,
        handleKeyDown,
        dragHandlers: {
            onPointerDown,
            onClickCapture,
        },
    };
}
