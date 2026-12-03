import { SportEventDetailSkeleton } from '@dimensiondev/ui/SportEventDetailSkeleton';
import { type ReactNode, Suspense } from 'react';

// Keep Suspense above `[id]` so switching between sibling events (e.g. series date pills)
// suspends an already-revealed boundary: the current event stays visible with the top
// route progress bar until the next event resolves, while initial entry still shows the skeleton.
export default function PolymarketEventLayout({ children }: { children: ReactNode }) {
    return <Suspense fallback={<SportEventDetailSkeleton />}>{children}</Suspense>;
}
