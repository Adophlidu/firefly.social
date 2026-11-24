'use client';

import 'swiper/css';

import { useState } from 'react';
import type { Swiper as SwiperClass } from 'swiper';
import { Navigation, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import { AdvertisementItem } from '#/components/Advertisement/AdvertisementItem.js';
import { useSwiperAutoAdvance } from '#/hooks/useSwiperAutoAdvance.js';
import type { Advertisement } from '#/types/advertisement.js';

interface Props extends React.HTMLProps<'div'> {
    items: Advertisement[];
    origin?: string;
}

export function AdvertisementSwiper({ items, origin }: Props) {
    const [swiper, setSwiper] = useState<SwiperClass | null>(null);
    useSwiperAutoAdvance(swiper, 8000);

    return (
        <Swiper
            className="ff-advertisement"
            pagination={{ clickable: true }}
            loop
            modules={[Pagination, Navigation]}
            onSwiper={setSwiper}
            spaceBetween={50}
        >
            {items.map((ad, index) => (
                <SwiperSlide key={index} className="w-96">
                    <AdvertisementItem ad={ad} origin={origin} />
                </SwiperSlide>
            ))}
        </Swiper>
    );
}
