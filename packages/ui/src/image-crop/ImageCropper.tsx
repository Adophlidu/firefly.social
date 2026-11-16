'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, type PointerEvent, useLayoutEffect, useRef, useState } from 'react';

import { clampCropState, getCropSize, type ImageCropState, resolveCropAspect } from '#/image-crop/cropMath.js';

export interface ImageCropperProps {
    className?: string;
    src: string;
    alt?: string;
    state: ImageCropState;
    onChange: (state: ImageCropState) => void;
}

// Room around the frame so the dimmed rest of the image stays visible
const FRAME_PADDING = 24;

interface Drag {
    pointerId: number;
    startX: number;
    startY: number;
    centerX: number;
    centerY: number;
}

/** A fixed crop frame over a draggable image; the parent owns preset and zoom through `state`. */
export const ImageCropper = memo(function ImageCropper({ className, src, alt, state, onChange }: ImageCropperProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<Drag | null>(null);
    const [box, setBox] = useState({ width: 0, height: 0 });
    const [natural, setNatural] = useState<{ src: string; width: number; height: number } | null>(null);

    useLayoutEffect(() => {
        const element = containerRef.current;
        if (!element) return;
        const observer = new ResizeObserver(([entry]) => {
            if (!entry) return;
            setBox({ width: entry.contentRect.width, height: entry.contentRect.height });
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const size = natural?.src === src ? natural : null;
    const ready = !!size && box.width > FRAME_PADDING * 2 && box.height > FRAME_PADDING * 2;

    let layout = null;
    if (ready) {
        const crop = clampCropState(state, size.width, size.height);
        const aspect = resolveCropAspect(crop.preset, size.width, size.height);
        const maxWidth = box.width - FRAME_PADDING * 2;
        const maxHeight = box.height - FRAME_PADDING * 2;
        const frameWidth = Math.min(maxWidth, maxHeight * aspect);
        const frameHeight = frameWidth / aspect;
        const frameLeft = (box.width - frameWidth) / 2;
        const frameTop = (box.height - frameHeight) / 2;
        const scale = frameWidth / getCropSize(crop, size.width, size.height).width;
        layout = {
            crop,
            scale,
            frame: { left: frameLeft, top: frameTop, width: frameWidth, height: frameHeight },
            image: {
                left: frameLeft + frameWidth / 2 - crop.centerX * size.width * scale,
                top: frameTop + frameHeight / 2 - crop.centerY * size.height * scale,
                width: size.width * scale,
                height: size.height * scale,
            },
        };
    }

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (!layout || dragRef.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            centerX: layout.crop.centerX,
            centerY: layout.crop.centerY,
        };
    };

    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId || !layout || !size) return;
        onChange(
            clampCropState(
                {
                    ...layout.crop,
                    centerX: drag.centerX - (event.clientX - drag.startX) / layout.image.width,
                    centerY: drag.centerY - (event.clientY - drag.startY) / layout.image.height,
                },
                size.width,
                size.height,
            ),
        );
    };

    const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
    };

    return (
        <div
            ref={containerRef}
            className={cn('relative touch-none select-none overflow-hidden', className)}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
        >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={src}
                alt={alt ?? ''}
                draggable={false}
                className={cn('absolute max-w-none cursor-move', { invisible: !layout })}
                style={layout?.image}
                onLoad={(event) =>
                    setNatural({
                        src,
                        width: event.currentTarget.naturalWidth,
                        height: event.currentTarget.naturalHeight,
                    })
                }
            />
            {layout ? (
                <div
                    className="border-highlight pointer-events-none absolute border-2 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)]"
                    style={layout.frame}
                />
            ) : null}
        </div>
    );
});
