import { CalendarPosterImage } from '@dimensiondev/ui/calendar/CalendarPosterImage';

import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';

interface ImageLoaderProps {
    src: string;
}

const MASK_DARK_FALLBACK = new URL('./assets/mask.dark.svg', import.meta.url).href;
const MASK_LIGHT_FALLBACK = new URL('./assets/mask.light.svg', import.meta.url).href;

export function ImageLoader({ src }: ImageLoaderProps) {
    const isDark = useIsDarkMode();
    return <CalendarPosterImage src={src} fallbackSrc={isDark ? MASK_DARK_FALLBACK : MASK_LIGHT_FALLBACK} />;
}
