'use client';

import { ImageCarousel, type ImageCarouselItem } from '@dimensiondev/ui/ImageCarousel';
import { memo, useState } from 'react';

function createImages(count: number, seed: string): ImageCarouselItem[] {
    return Array.from({ length: count }, (_, index) => ({
        id: `${seed}-${index}`,
        src: `https://picsum.photos/seed/${seed}-${index}/384/480`,
        alt: `Sample ${index + 1}`,
    }));
}

export const ImageCarouselDemo = memo(function ImageCarouselDemo() {
    const [images, setImages] = useState(() => createImages(20, 'firefly-carousel'));

    return (
        <div className="flex w-full max-w-[560px] flex-col gap-2">
            <ImageCarousel
                images={images}
                onRemove={(image) => setImages((list) => list.filter((x) => x.id !== image.id))}
            />
            <span className="text-medium text-secondary">{images.length} images</span>
        </div>
    );
});

export const ImageCarouselReadonlyDemo = memo(function ImageCarouselReadonlyDemo() {
    return (
        <div className="w-full max-w-[560px]">
            <ImageCarousel images={createImages(6, 'firefly-carousel-ro')} />
        </div>
    );
});
