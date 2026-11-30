'use client';

import { Trans } from '@lingui/react/macro';
import { memo, type MouseEvent } from 'react';

// Hidden route copies (cacheComponents Activity) also render a <main>, so pick the visible one
// instead of jumping to a fixed id.
function findVisibleMain() {
    return Array.from(document.querySelectorAll('main')).find((el) => el.getClientRects().length > 0);
}

function onClick(event: MouseEvent<HTMLAnchorElement>) {
    const main = findVisibleMain();
    if (!main) return;
    event.preventDefault();
    if (!main.hasAttribute('tabindex')) {
        main.setAttribute('tabindex', '-1');
        // A focus target only, not a control: no ring around the whole column.
        main.classList.add('outline-none');
    }
    main.focus();
}

/** WCAG 2.4.1: the first tab stop on every page jumps past the sidebar to the page content. */
export const SkipToContent = memo(function SkipToContent() {
    return (
        <a
            href="#main"
            onClick={onClick}
            className="sr-only rounded-full border border-line bg-primaryBottom px-4 py-2 text-sm font-bold text-main focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100]"
        >
            <Trans>Skip to main content</Trans>
        </a>
    );
});
