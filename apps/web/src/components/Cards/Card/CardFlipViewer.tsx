'use client';

import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import { CardImage } from '#/components/Cards/shared/CardImage.js';
import { openCardViewerModal } from '#/controllers/openCardViewerModal.js';

/** How long each face stays up before the viewer flips on its own. */
export const CARD_FLIP_INTERVAL = 5_000;

type CardFace = 'front' | 'back';

interface CardFlipViewerProps {
    frontImageUrl: string | null | undefined;
    backImageUrl: string | null | undefined;
    name: string;
    className?: string;
}

const FACE_CLASS_NAME =
    'absolute inset-0 size-full rounded-none [backface-visibility:hidden] motion-reduce:transition-opacity motion-reduce:duration-[600ms]';

/**
 * The graded card on a dark stage, flipping front ↔ back every 5 s (a cross-fade under
 * `prefers-reduced-motion`). Picking a thumbnail locks that face and stops the auto flip.
 */
export const CardFlipViewer = memo(function CardFlipViewer({
    frontImageUrl,
    backImageUrl,
    name,
    className,
}: CardFlipViewerProps) {
    const { t } = useLingui();
    const [face, setFace] = useState<CardFace>('front');
    const [locked, setLocked] = useState(false);
    const hasBack = !!backImageUrl;
    const showBack = hasBack && face === 'back';

    useEffect(() => {
        if (!hasBack || locked) return;
        const timer = setInterval(() => {
            setFace((current) => (current === 'front' ? 'back' : 'front'));
        }, CARD_FLIP_INTERVAL);
        return () => clearInterval(timer);
    }, [hasBack, locked]);

    const selectFace = (next: CardFace) => {
        setFace(next);
        setLocked(true);
    };

    const openZoom = () => {
        const images = [
            frontImageUrl ? { src: frontImageUrl, alt: t`Front of ${name}` } : null,
            backImageUrl ? { src: backImageUrl, alt: t`Back of ${name}` } : null,
        ].filter((image): image is { src: string; alt: string } => !!image);
        if (!images.length) return;
        openCardViewerModal({ images, index: showBack && frontImageUrl ? 1 : 0, title: name });
    };

    const thumbnails: Array<{ face: CardFace; src: string | null | undefined; label: string }> = hasBack
        ? [
              { face: 'front', src: frontImageUrl, label: t`Show front of ${name}` },
              { face: 'back', src: backImageUrl, label: t`Show back of ${name}` },
          ]
        : [{ face: 'front', src: frontImageUrl, label: t`Show front of ${name}` }];

    return (
        <div className={cn('flex w-full flex-col items-center md:w-[400px] md:shrink-0', className)}>
            <div
                className="relative aspect-[400/340] w-full overflow-hidden rounded-2xl bg-[#14171A] shadow-[0_12px_36px_rgba(0,0,0,0.24)] [perspective:1600px]"
                data-face={showBack ? 'back' : 'front'}
                data-testid="card-flip-stage"
            >
                <div
                    className={cn(
                        'relative size-full transition-transform duration-[600ms] ease-in-out [transform-style:preserve-3d] motion-reduce:transition-none',
                        { 'motion-safe:[transform:rotateY(180deg)]': showBack },
                    )}
                >
                    <CardImage
                        src={frontImageUrl}
                        alt={t`Front of ${name}`}
                        priority
                        sizes="(max-width: 768px) 100vw, 400px"
                        className={cn(FACE_CLASS_NAME, { 'motion-reduce:opacity-0': showBack })}
                    />
                    {hasBack ? (
                        <CardImage
                            src={backImageUrl}
                            alt={t`Back of ${name}`}
                            sizes="(max-width: 768px) 100vw, 400px"
                            className={cn(
                                FACE_CLASS_NAME,
                                '[transform:rotateY(180deg)] motion-reduce:[transform:none]',
                                { 'motion-reduce:opacity-0': !showBack },
                            )}
                        />
                    ) : null}
                </div>

                <button
                    type="button"
                    aria-label={t`Zoom`}
                    className="absolute right-2.5 top-2.5 z-10 rounded-full border border-white/20 bg-black/60 p-2 text-white opacity-70 backdrop-blur-[2px] transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    onClick={openZoom}
                >
                    <SearchIcon width={20} height={20} />
                </button>

                {hasBack ? (
                    <div
                        aria-hidden
                        className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/40 px-3 py-2 backdrop-blur-sm"
                    >
                        {(['front', 'back'] as const).map((dot) => (
                            <span
                                key={dot}
                                className={cn(
                                    'h-2 rounded-full transition-all duration-300',
                                    dot === (showBack ? 'back' : 'front')
                                        ? 'w-12 bg-gradient-to-r from-[#7C67E0] to-[#EF69AC]'
                                        : 'w-2 bg-white/25',
                                )}
                            />
                        ))}
                    </div>
                ) : null}
            </div>

            <div className="flex items-center justify-center gap-2 py-4">
                {thumbnails.map((thumbnail) => {
                    const selected = (showBack ? 'back' : 'front') === thumbnail.face;
                    return (
                        <button
                            key={thumbnail.face}
                            type="button"
                            aria-label={thumbnail.label}
                            aria-pressed={selected}
                            className={cn(
                                'rounded-xl p-0.5 outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-main',
                                selected
                                    ? 'bg-gradient-to-br from-[#EC4E9D] to-[#6B56D6]'
                                    : 'bg-line opacity-60 hover:opacity-100',
                            )}
                            onClick={() => selectFace(thumbnail.face)}
                        >
                            <CardImage
                                src={thumbnail.src}
                                alt=""
                                sizes="72px"
                                fit="cover"
                                className="size-[68px] rounded-[10px]"
                            />
                        </button>
                    );
                })}
            </div>
        </div>
    );
});
