import type { MarkupLinkComponentProps, MarkupServices } from '@dimensiondev/ui/markupServices';
import { formatUrl } from '@dimensiondev/utils/formatUrl';
import type { ReactNode } from 'react';

import { isValidUrl } from '#/helpers/isValidUrl.js';

/**
 * Non-interactive link — the compact reply / list preview. A bare URL collapses
 * to its shortened form; anything else renders as its text.
 *
 * Kept apart from {@link file://./fireflyMarkupServices.tsx} so the plain-links
 * path stays free of the provider / singleton-modal import graph.
 */
export function PlainMarkupLink({ children }: MarkupLinkComponentProps): ReactNode {
    const text = typeof children === 'string' ? children : null;
    return <span>{text && isValidUrl(text) ? formatUrl(text, 30) : children}</span>;
}

/** Links render as plain formatted text; every other entity degrades to styled text. */
export const PLAIN_MARKUP_SERVICES: MarkupServices = { LinkComponent: PlainMarkupLink };
