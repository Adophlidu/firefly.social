'use client';

import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { Trans } from '@lingui/react/macro';
import { memo, type RefObject, useEffect, useState } from 'react';

import { getAssistantSelection } from '#/lib/assistantSelection.js';

const BUTTON_GAP_PX = 8;
const VIEWPORT_MARGIN_PX = 16;

interface SelectionAskButtonProps {
    /** The scrolling thread; the button hides when it scrolls. */
    containerRef: RefObject<HTMLElement | null>;
    onAsk: (text: string) => void;
}

interface SelectionAnchor {
    text: string;
    top: number;
    left: number;
}

/** "Ask Firefly AI" over text selected inside an assistant reply. */
export const SelectionAskButton = memo(function SelectionAskButton({ containerRef, onAsk }: SelectionAskButtonProps) {
    const [anchor, setAnchor] = useState<SelectionAnchor | null>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const sync = () => {
            const selection = getAssistantSelection(window.getSelection(), container);
            if (!selection) {
                setAnchor(null);
                return;
            }
            const rect = selection.range.getBoundingClientRect();
            setAnchor({
                text: selection.text,
                top: rect.top - BUTTON_GAP_PX,
                left: Math.min(
                    Math.max(rect.left + rect.width / 2, VIEWPORT_MARGIN_PX),
                    window.innerWidth - VIEWPORT_MARGIN_PX,
                ),
            });
        };
        // Wait for the pointer/key to settle so the button does not chase a drag.
        const syncSoon = () => requestAnimationFrame(sync);
        const hideWhenCleared = () => {
            if (window.getSelection()?.isCollapsed) setAnchor(null);
        };
        const hide = () => setAnchor(null);

        document.addEventListener('pointerup', syncSoon);
        document.addEventListener('keyup', syncSoon);
        document.addEventListener('selectionchange', hideWhenCleared);
        container.addEventListener('scroll', hide, { passive: true });
        window.addEventListener('resize', hide);
        return () => {
            document.removeEventListener('pointerup', syncSoon);
            document.removeEventListener('keyup', syncSoon);
            document.removeEventListener('selectionchange', hideWhenCleared);
            container.removeEventListener('scroll', hide);
            window.removeEventListener('resize', hide);
        };
    }, [containerRef]);

    if (!anchor) return null;

    return (
        <button
            type="button"
            className="fixed z-30 flex -translate-x-1/2 -translate-y-full items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-primaryBottom px-3 py-1.5 text-sm font-bold text-main shadow-popover hover:bg-[linear-gradient(var(--color-light-bg),var(--color-light-bg))]"
            style={{ top: anchor.top, left: anchor.left }}
            // Keep the selection alive until the click lands.
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
                // Clear first: removing ranges after the composer takes focus drops its caret.
                window.getSelection()?.removeAllRanges();
                setAnchor(null);
                onAsk(anchor.text);
            }}
        >
            <FireflyAiIcon width={16} height={16} className="shrink-0" />
            <Trans>Ask Firefly AI</Trans>
        </button>
    );
});
