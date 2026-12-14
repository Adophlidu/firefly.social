'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, type PointerEvent, useEffect, useRef, useState } from 'react';

import { Image } from '#/esm/Image.js';
import { clampPan } from '#/helpers/cards/clampPan.js';
import { getContainedImageRect } from '#/helpers/cards/getContainedImageRect.js';
import { getLoupeBackground } from '#/helpers/cards/getLoupeBackground.js';

const MAX_TOUCH_SCALE = 4;
const DOUBLE_TAP_DELAY = 300;
const DOUBLE_TAP_DISTANCE = 30;
/** A touch that moves further than this is a pan, not a tap. */
const TAP_SLOP = 10;

interface Point {
    x: number;
    y: number;
}

interface Lens {
    left: number;
    top: number;
    backgroundSize: string;
    backgroundPosition: string;
    /** The already displayed (optimised) image, used until the original has loaded. */
    fallbackUrl: string;
}

interface Transform {
    scale: number;
    x: number;
    y: number;
}

type Gesture =
    | { type: 'pan'; start: Point; origin: Transform; moved: boolean }
    | { type: 'pinch'; distance: number; midpoint: Point; origin: Transform };

const IDENTITY: Transform = { scale: 1, x: 0, y: 0 };

function distanceBetween(a: Point, b: Point) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

interface CardLoupeImageProps {
    src: string;
    alt: string;
    zoom?: number;
    lensSize?: number;
    className?: string;
}

/**
 * A card image with a magnifier. A mouse gets a square lens centred on the cursor showing the area
 * under it `zoom` times larger; touch gets double-tap and pinch zoom (1x to 4x) with one-finger pan.
 * The full-size original is fetched only on the first hover or zoom gesture.
 */
export const CardLoupeImage = memo(function CardLoupeImage({
    src,
    alt,
    zoom = 2.5,
    lensSize = 200,
    className,
}: CardLoupeImageProps) {
    const stageRef = useRef<HTMLDivElement>(null);
    const preloadRef = useRef<HTMLImageElement | null>(null);
    const pointersRef = useRef(new Map<number, Point>());
    const gestureRef = useRef<Gesture | null>(null);
    const lastTapRef = useRef<(Point & { time: number }) | null>(null);

    const [lens, setLens] = useState<Lens | null>(null);
    const [originalReady, setOriginalReady] = useState(false);
    const [transform, setTransform] = useState<Transform>(IDENTITY);
    const [gesturing, setGesturing] = useState(false);

    useEffect(() => {
        return () => {
            if (preloadRef.current) preloadRef.current.onload = null;
        };
    }, []);

    const preloadOriginal = () => {
        if (preloadRef.current) return;
        const image = new window.Image();
        image.onload = () => setOriginalReady(true);
        image.src = src;
        preloadRef.current = image;
    };

    const getStage = () => {
        const stage = stageRef.current;
        if (!stage) return null;
        const rect = stage.getBoundingClientRect();
        return { stage, rect, center: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } };
    };

    const updateLens = (pointer: Point) => {
        const current = getStage();
        if (!current) return;
        const img = current.stage.querySelector('img');
        const picture = getContainedImageRect({
            box: current.rect,
            naturalWidth: img?.naturalWidth ?? 0,
            naturalHeight: img?.naturalHeight ?? 0,
        });
        const inside =
            pointer.x >= picture.left &&
            pointer.x <= picture.left + picture.width &&
            pointer.y >= picture.top &&
            pointer.y <= picture.top + picture.height;
        if (!inside || picture.width <= 0 || picture.height <= 0) {
            setLens(null);
            return;
        }
        setLens({
            ...getLoupeBackground({ pointer, image: picture, zoom, lensSize }),
            left: pointer.x - lensSize / 2,
            top: pointer.y - lensSize / 2,
            fallbackUrl: img?.currentSrc || img?.src || src,
        });
    };

    const clampTransform = (next: Transform): Transform => {
        const current = getStage();
        if (!current || next.scale <= 1) return IDENTITY;
        return {
            scale: next.scale,
            ...clampPan({ translate: next, scale: next.scale, stage: current.rect }),
        };
    };

    const startGesture = () => {
        const pointers = [...pointersRef.current.values()];
        if (pointers.length >= 2) {
            const [a, b] = pointers as [Point, Point];
            preloadOriginal();
            gestureRef.current = {
                type: 'pinch',
                distance: distanceBetween(a, b),
                midpoint: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
                origin: transform,
            };
        } else if (pointers.length === 1) {
            gestureRef.current = { type: 'pan', start: pointers[0]!, origin: transform, moved: false };
        } else {
            gestureRef.current = null;
        }
    };

    const onDoubleTap = (tap: Point) => {
        if (transform.scale > 1) {
            setTransform(IDENTITY);
            return;
        }
        const current = getStage();
        if (!current) return;
        preloadOriginal();
        // Keep the tapped point under the finger: translate + zoom * offset = offset.
        const offset = { x: tap.x - current.center.x, y: tap.y - current.center.y };
        setTransform(clampTransform({ scale: zoom, x: offset.x * (1 - zoom), y: offset.y * (1 - zoom) }));
    };

    const onPointerEnter = (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType !== 'mouse') return;
        preloadOriginal();
        updateLens({ x: event.clientX, y: event.clientY });
    };

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === 'mouse') return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        setGesturing(true);
        startGesture();
    };

    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const pointer = { x: event.clientX, y: event.clientY };
        if (event.pointerType === 'mouse') {
            updateLens(pointer);
            return;
        }
        if (!pointersRef.current.has(event.pointerId)) return;
        pointersRef.current.set(event.pointerId, pointer);

        const gesture = gestureRef.current;
        const current = getStage();
        if (!gesture || !current) return;

        if (gesture.type === 'pinch') {
            const [a, b] = [...pointersRef.current.values()] as [Point, Point];
            if (!b || gesture.distance <= 0) return;
            const scale = Math.min(
                MAX_TOUCH_SCALE,
                Math.max(1, (gesture.origin.scale * distanceBetween(a, b)) / gesture.distance),
            );
            // The image point that was under the starting midpoint stays under the current one.
            const startMid = { x: gesture.midpoint.x - current.center.x, y: gesture.midpoint.y - current.center.y };
            const mid = { x: (a.x + b.x) / 2 - current.center.x, y: (a.y + b.y) / 2 - current.center.y };
            const anchor = {
                x: (startMid.x - gesture.origin.x) / gesture.origin.scale,
                y: (startMid.y - gesture.origin.y) / gesture.origin.scale,
            };
            setTransform(clampTransform({ scale, x: mid.x - scale * anchor.x, y: mid.y - scale * anchor.y }));
            return;
        }

        const dx = pointer.x - gesture.start.x;
        const dy = pointer.y - gesture.start.y;
        if (!gesture.moved && Math.hypot(dx, dy) > TAP_SLOP) gesture.moved = true;
        if (gesture.moved && gesture.origin.scale > 1) {
            setTransform(clampTransform({ ...gesture.origin, x: gesture.origin.x + dx, y: gesture.origin.y + dy }));
        }
    };

    const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === 'mouse') return;
        if (!pointersRef.current.has(event.pointerId)) return;
        const gesture = gestureRef.current;
        pointersRef.current.delete(event.pointerId);

        if (event.type === 'pointerup' && gesture?.type === 'pan' && !gesture.moved) {
            const tap = { x: event.clientX, y: event.clientY, time: event.timeStamp };
            const last = lastTapRef.current;
            if (last && tap.time - last.time <= DOUBLE_TAP_DELAY && distanceBetween(last, tap) <= DOUBLE_TAP_DISTANCE) {
                lastTapRef.current = null;
                onDoubleTap(tap);
            } else {
                lastTapRef.current = tap;
            }
        }

        if (pointersRef.current.size === 0) {
            gestureRef.current = null;
            setGesturing(false);
        } else {
            // Pinch → pan with the finger left on the screen, from the current transform.
            startGesture();
        }
    };

    const onPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === 'mouse') setLens(null);
    };

    const zoomed = transform.scale > 1;

    return (
        <div
            ref={stageRef}
            className={cn(
                'relative touch-none select-none overflow-hidden',
                // The lens is centred on the cursor, which would cover the point being inspected.
                { 'cursor-none': !!lens },
                className,
            )}
            data-testid="card-loupe-stage"
            onPointerEnter={onPointerEnter}
            onPointerMove={onPointerMove}
            onPointerLeave={onPointerLeave}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
        >
            <div
                className={cn('absolute inset-0', {
                    'motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out': !gesturing,
                })}
                style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})` }}
                data-testid="card-loupe-transform"
            >
                <Image
                    src={src}
                    alt={alt}
                    fill
                    priority
                    draggable={false}
                    sizes="(max-width: 768px) 90vw, 80vh"
                    className="object-contain"
                />
                {zoomed && originalReady ? (
                    <Image src={src} alt="" aria-hidden fill unoptimized draggable={false} className="object-contain" />
                ) : null}
            </div>
            {lens ? (
                <div
                    aria-hidden
                    data-testid="card-loupe-lens"
                    className="pointer-events-none fixed z-10 rounded-lg bg-black bg-no-repeat shadow-[0_12px_40px_rgba(0,0,0,0.6)] ring-1 ring-white/40"
                    style={{
                        left: lens.left,
                        top: lens.top,
                        width: lensSize,
                        height: lensSize,
                        backgroundImage: `url(${JSON.stringify(originalReady ? src : lens.fallbackUrl)})`,
                        backgroundSize: lens.backgroundSize,
                        backgroundPosition: lens.backgroundPosition,
                    }}
                />
            ) : null}
        </div>
    );
});
