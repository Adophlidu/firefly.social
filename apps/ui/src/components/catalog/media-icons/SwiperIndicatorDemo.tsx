'use client';

import { SwiperIndicator } from '@dimensiondev/ui/SwiperIndicator';
import { memo, useState } from 'react';

export const SwiperIndicatorDemo = memo(function SwiperIndicatorDemo() {
    const [activeIndex, setActiveIndex] = useState(0);
    return <SwiperIndicator activeIndex={activeIndex} total={4} onChange={setActiveIndex} />;
});
