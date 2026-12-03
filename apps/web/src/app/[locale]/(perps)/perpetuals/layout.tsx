import { type ReactNode, Suspense } from 'react';

import { PerpetualsSkeleton } from '#/components/Perps/PerpetualsSkeleton.js';
import { PerpsClientProvider } from '#/components/Perps/PerpsClientProvider.js';

// Keep PerpsClientProvider and the page-level Suspense boundary above `[coin]` so switching
// markets preserves the live Hyperliquid client/WebSocket and avoids flashing PerpetualsSkeleton
// on sibling coin transitions while initial entry still shows it.
export default function PerpetualsLayout({ children }: { children: ReactNode }) {
    return (
        <PerpsClientProvider>
            <Suspense fallback={<PerpetualsSkeleton />}>{children}</Suspense>
        </PerpsClientProvider>
    );
}
