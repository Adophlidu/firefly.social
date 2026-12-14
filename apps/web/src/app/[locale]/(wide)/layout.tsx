import { type ReactNode, Suspense } from 'react';

import { ComposeWatcher } from '#/components/Compose/ComposeWatcher.js';

// Messages, chat and cards: the content column takes the full width next to the app
// shell's navigation sidebar, with no right aside. The right border lives on
// this shell (not the page embeds) so it survives the segment error boundary —
// otherwise a crash swaps ChatEmbed/DmEmbed for ErrorHandler and the border
// disappears. Media viewer opens flush to the viewport edge, same as before.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <main className="w-full md:border-r md:border-line lg:[&:has([data-media-viewer])]:border-r-0">
                {children}
            </main>
            <Suspense fallback={null}>
                <ComposeWatcher />
            </Suspense>
        </>
    );
}
