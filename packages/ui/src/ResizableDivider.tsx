'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react';

export interface ResizableDividerProps {
    /** Fires with the pointer's horizontal movement (px) since the last event. */
    onResize: (delta: number) => void;
    onDragStart?: () => void;
    onDragEnd?: () => void;
}

/** Vertical drag handle for a horizontal split pane. */
export const ResizableDivider = memo(function ResizableDivider({
    onResize,
    onDragStart,
    onDragEnd,
}: ResizableDividerProps) {
    const [isDragging, setIsDragging] = useState(false);
    const startPosRef = useRef(0);
    const isDraggingRef = useRef(false);
    const onResizeRef = useRef(onResize);
    const onDragStartRef = useRef(onDragStart);
    const onDragEndRef = useRef(onDragEnd);
    const removeListenersRef = useRef<(() => void) | null>(null);
    onResizeRef.current = onResize;
    onDragStartRef.current = onDragStart;
    onDragEndRef.current = onDragEnd;

    const endDrag = useCallback(() => {
        if (!isDraggingRef.current) return;
        isDraggingRef.current = false;
        removeListenersRef.current?.();
        removeListenersRef.current = null;
        setIsDragging(false);
        onDragEndRef.current?.();
    }, []);

    const handlePointerDown = useCallback(
        (event: ReactPointerEvent<HTMLDivElement>) => {
            event.preventDefault();
            startPosRef.current = event.clientX;
            isDraggingRef.current = true;
            setIsDragging(true);
            event.currentTarget.setPointerCapture(event.pointerId);
            onDragStartRef.current?.();

            const handlePointerMove = (moveEvent: PointerEvent) => {
                if (!isDraggingRef.current) return;
                const delta = moveEvent.clientX - startPosRef.current;
                if (delta === 0) return;
                startPosRef.current = moveEvent.clientX;
                onResizeRef.current(delta);
            };

            window.addEventListener('pointermove', handlePointerMove);
            window.addEventListener('pointerup', endDrag);
            window.addEventListener('pointercancel', endDrag);
            removeListenersRef.current = () => {
                window.removeEventListener('pointermove', handlePointerMove);
                window.removeEventListener('pointerup', endDrag);
                window.removeEventListener('pointercancel', endDrag);
            };
        },
        [endDrag],
    );

    useEffect(() => () => endDrag(), [endDrag]);

    useEffect(() => {
        if (!isDragging) return;
        const previousCursor = document.body.style.cursor;
        const previousUserSelect = document.body.style.userSelect;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        return () => {
            document.body.style.cursor = previousCursor;
            document.body.style.userSelect = previousUserSelect;
        };
    }, [isDragging]);

    return (
        <div
            className="group relative z-10 flex w-1 shrink-0 cursor-col-resize touch-none items-center justify-center select-none"
            onPointerDown={handlePointerDown}
            role="separator"
            aria-orientation="vertical"
        >
            <span
                aria-hidden
                className="bg-line pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2"
            />
            <span
                aria-hidden
                className={classNames(
                    'pointer-events-none relative h-8 w-1 rounded-full transition-[opacity,background-color] duration-150',
                    isDragging ? 'bg-main' : 'bg-third opacity-0 group-hover:opacity-100',
                )}
            />
        </div>
    );
});
