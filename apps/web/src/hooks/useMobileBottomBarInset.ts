import { type RefObject, useEffect } from 'react';

const PROPERTY = '--mobile-bottom-bar-height';

/**
 * Publishes the rendered height of a page's fixed bottom action bar (Buy/Sell, Join…) as
 * `--mobile-bottom-bar-height` on <html>, so floating chrome such as the wallet button sits
 * above it instead of covering it (#11852). A hidden bar measures 0.
 */
export function useMobileBottomBarInset(ref: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const root = document.documentElement;
        const update = () => root.style.setProperty(PROPERTY, `${element.offsetHeight}px`);
        update();

        const observer = new ResizeObserver(update);
        observer.observe(element);
        return () => {
            observer.disconnect();
            root.style.removeProperty(PROPERTY);
        };
    }, [ref]);
}
