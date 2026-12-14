'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { cn } from '@dimensiondev/utils/cn';
import { DialogTitle } from '@headlessui/react';
import { useLingui } from '@lingui/react/macro';
import { type Ref, useEffect, useState } from 'react';

import { CardLoupeImage } from '#/components/Cards/shared/CardLoupeImage.js';
import { Image } from '#/esm/Image.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { CardViewerModalOpenProps, CardViewerModalRefType } from '#/modals/CardViewerModal/refs.js';

interface Props {
    ref: Ref<CardViewerModalRefType>;
}

/** The dialog's accessible name: the viewer is a bare stage with no title bar to carry it. */
function ViewerName({ children }: { children: string }) {
    return <DialogTitle className="sr-only">{children}</DialogTitle>;
}

/**
 * The full-screen card viewer: the card on a black stage with a magnifier (see `CardLoupeImage`)
 * and front / back thumbnails. Escape or the close button closes it; ← / → switch the image.
 */
export function CardViewerModal({ ref }: Props) {
    const { t } = useLingui();
    const [props, setProps] = useState<CardViewerModalOpenProps>();
    const [index, setIndex] = useState(0);

    const [open, dispatch] = useSingletonModal(ref, {
        name: 'card-viewer-modal',
        onOpen: (openProps) => {
            setProps(openProps);
            setIndex(Math.max(0, Math.min(openProps.index ?? 0, openProps.images.length - 1)));
        },
        onClose: () => setProps(undefined),
    });

    const imageCount = props?.images.length ?? 0;

    // On the window rather than the panel: the arrows must work wherever the focus is while the
    // viewer is open (the focus trap may leave it on the document body).
    useEffect(() => {
        if (!open || imageCount < 2) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                setIndex((value) => Math.max(0, value - 1));
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                setIndex((value) => Math.min(imageCount - 1, value + 1));
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, imageCount]);

    const image = props?.images[index];
    if (!props || !image) return null;

    const { images } = props;
    const close = () => dispatch?.close();

    return (
        <Modal open={open} disableDialogClose={false} enableBackdrop={false} onClose={close}>
            <div className="fixed inset-0 flex flex-col items-center justify-center gap-6 bg-black px-4 py-16 text-white outline-none">
                <ViewerName>{props.title ?? image.alt}</ViewerName>

                <button
                    type="button"
                    aria-label={t`Close`}
                    className="absolute right-4 top-4 z-20 flex size-11 items-center justify-center rounded-full border border-white/30 text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    onClick={close}
                >
                    <CloseIcon width={20} height={20} />
                </button>

                {/* 80vh / 90vw square, shrunk on short screens so the thumbnails below still fit. */}
                <CardLoupeImage
                    key={image.src}
                    src={image.src}
                    alt={image.alt}
                    className={
                        images.length > 1
                            ? 'size-[min(80vh,90vw,calc(100dvh-13.5rem))]'
                            : 'size-[min(80vh,90vw,calc(100dvh-8rem))]'
                    }
                />

                {images.length > 1 ? (
                    <div className="flex shrink-0 items-center justify-center gap-3">
                        {images.map((item, itemIndex) => {
                            const selected = itemIndex === index;
                            return (
                                <button
                                    key={item.src}
                                    type="button"
                                    aria-label={item.alt}
                                    aria-pressed={selected}
                                    className={cn(
                                        'relative size-16 overflow-hidden rounded-lg bg-white/5 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                                        selected ? 'ring-2 ring-white' : 'opacity-60 hover:opacity-100',
                                    )}
                                    onClick={() => setIndex(itemIndex)}
                                >
                                    <Image src={item.src} alt="" fill sizes="64px" className="object-cover" />
                                </button>
                            );
                        })}
                    </div>
                ) : null}
            </div>
        </Modal>
    );
}
