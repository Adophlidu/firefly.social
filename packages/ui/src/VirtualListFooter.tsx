'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { VirtualListFooterBottomText } from '@dimensiondev/ui/VirtualListFooterBottomText';
import { memo, type ReactNode, useCallback, useEffect, useState } from 'react';
import { useInView } from 'react-cool-inview';

function useVirtualListScrollable(id: string | undefined) {
    const [isScrollable, setIsScrollable] = useState<boolean>(false);

    const onDetect = useCallback(() => {
        if (!id) return;
        const virtualScroller = document.getElementById(id);
        if (!virtualScroller) return;

        let nextScrollable: boolean;
        if (
            window.getComputedStyle(virtualScroller).overflow === 'visible' ||
            virtualScroller.getAttribute('data-use-window-scroll') === 'true'
        ) {
            nextScrollable = virtualScroller.offsetTop + virtualScroller.clientHeight > window.innerHeight;
        } else {
            const virtualList = virtualScroller.querySelector('[data-testid="virtuoso-item-list"]');
            if (!virtualList) return;
            nextScrollable = virtualScroller.clientHeight <= virtualList.clientHeight;
        }

        setIsScrollable((prev) => (prev === nextScrollable ? prev : nextScrollable));
    }, [id]);

    useEffect(() => {
        if (!id) return;
        // Defer initial detection to avoid triggering during Virtuoso's initialization
        // which can cause reactive cycles with restoreStateFrom
        const timeoutId = window.setTimeout(onDetect, 0);
        return () => window.clearTimeout(timeoutId);
    }, [id, onDetect]);

    useEffect(() => {
        if (!id || typeof ResizeObserver === 'undefined') return;

        const virtualScroller = document.getElementById(id);
        if (!virtualScroller) return;

        const resizeObserver = new ResizeObserver(onDetect);
        resizeObserver.observe(virtualScroller);

        const virtualList = virtualScroller.querySelector('[data-testid="virtuoso-item-list"]');
        if (virtualList instanceof HTMLElement) {
            resizeObserver.observe(virtualList);
        }

        return () => resizeObserver.disconnect();
    }, [id, onDetect]);

    return [isScrollable, onDetect] as const;
}

export interface VirtualListFooterProps {
    context?: {
        hasNextPage?: boolean;
        fetchNextPage?: () => Promise<unknown>;
        isFetching?: boolean;
        itemsRendered: boolean;
        isScrollable?: boolean;
        virtualListId?: string;
        footerText?: ReactNode;
    };
}

export const VirtualListFooter = memo<VirtualListFooterProps>(function VirtualListFooter({ context }) {
    const [isScrollable, onDetectScrollable] = useVirtualListScrollable(context?.virtualListId);
    const hasNextPage = context?.hasNextPage;
    const isFetching = context?.isFetching;
    const fetchNextPage = context?.fetchNextPage;
    /**
     * https://github.com/petyosi/react-virtuoso/issues/364
     * Similar to the problem mentioned above, sometimes when loading has already appeared within the window,
     * it does not yet request for the next page.
     */
    const { observe, inView } = useInView({
        rootMargin: '0px 0px',
    });

    /**
     * Sometimes the first page data may not be enough to fill the entire screen, causing the loading icon to always be in the inView state.
     * This prevents correctly fetching the next page, so we use effect to trigger fetching the next page.
     */
    useEffect(() => {
        if (inView && hasNextPage && !isFetching) {
            fetchNextPage?.();
        }
    }, [fetchNextPage, hasNextPage, inView, isFetching]);

    useEffect(() => {
        if (!hasNextPage) {
            onDetectScrollable();
        }
    }, [hasNextPage, onDetectScrollable]);

    if (!hasNextPage) {
        const shouldShowBottomText = context?.isScrollable ?? isScrollable;
        if (!shouldShowBottomText) return null;
        if (!context?.footerText) return null;
        return <VirtualListFooterBottomText text={context.footerText} />;
    }

    if (!context.itemsRendered) return null;

    return (
        <div className="flex items-center justify-center p-2" ref={observe}>
            {/* Spin only on screen: off-screen it still recalcs style every frame. */}
            <LoadingIcon size="sm" animate={inView} />
        </div>
    );
});
