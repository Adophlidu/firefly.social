'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react';

export interface ResizableDividerProps {
    /** Fires with the pointer's horizontal movement (px) since the last event. */
    onResize: (delta: number) => void;
}

/** Vertical drag handle for a horizontal split pane. */
export const ResizableDivider = memo(function ResizableDivider({ onResize }: ResizableDividerProps) {
    const [isDragging, setIsDragging] = useState(false);
    const startPosRef = useRef(0);
    const isDraggingRef = useRef(false);
    isDraggingRef.current = isDragging;

    const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
        event.preventDefault();
        startPosRef.current = event.clientX;
        isDraggingRef.current = true;
        setIsDragging(true);
        event.currentTarget.setPointerCapture(event.pointerId);
    }, []);

    const handlePointerMove = useCallback(
        (event: ReactPointerEvent<HTMLDivElement>) => {
            if (!isDraggingRef.current) return;
            const delta = event.clientX - startPosRef.current;
            startPosRef.current = event.clientX;
            onResize(delta);
        },
        [onResize],
    );

    const handlePointerUp = useCallback(() => {
        isDraggingRef.current = false;
        setIsDragging(false);
    }, []);

    useEffect(() => {
        if (!isDragging) return;
        const handleGlobalPointerUp = () => setIsDragging(false);
        window.addEventListener('pointerup', handleGlobalPointerUp);
        return () => window.removeEventListener('pointerup', handleGlobalPointerUp);
    }, [isDragging]);

    return (
        <div
            className={classNames('border-line bg-lightBg w-1 shrink-0 cursor-col-resize border-x select-none')}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="separator"
            aria-orientation="vertical"
        />
    );
});
