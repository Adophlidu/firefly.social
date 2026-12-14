import { cn } from '@dimensiondev/utils/cn';
import type { ReactNode } from 'react';

import { CARDS_PAGE_BACKGROUND } from '#/components/Cards/shared/cardsSurfaces.js';

// The Cards pages share the light gray page background their white blocks sit on.
export default function Layout({ children }: { children: ReactNode }) {
    return <div className={cn('min-h-dvh', CARDS_PAGE_BACKGROUND)}>{children}</div>;
}
