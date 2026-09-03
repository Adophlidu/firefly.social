import '@dimensiondev/ui/snap/Snap.css';

import type { CatalogCategory } from '#/catalog/types.js';
import { SnapAccentSwatchDemo, SnapCardDemo } from '#/components/catalog/product/snap/SnapDemo.js';

export const snapCategory: CatalogCategory = {
    slug: 'snap',
    section: 'product',
    label: 'Snap',
    description:
        'Farcaster Snap — a server-driven JSON UI protocol (like Frames, no iframe). The worker digests a Snap URL into a component tree; these primitives render it. Card.tsx in apps/web wraps them with the JFS submit / open-url / token actions.',
    entries: [
        {
            slug: 'snap-card',
            title: 'Snap Element Renderer',
            description:
                'Live @dimensiondev/ui/snap/SnapElementRenderer + SnapContextProvider — the recursive renderer for a Snap UI tree. Every interactive element (input, slider, switch, toggle group, cell grid) reads and writes field state through SnapContextProvider; the accent theme colour drives buttons, badges, charts, and progress. Pick an accent above; interact with the fields; `onAction` fires on button press. Toggle `pending` to pass `loading` — the app sets it while a submit is in flight, which disables every SnapButton.',
            examples: [
                {
                    render: <SnapCardDemo />,
                    usage: `import { SnapContextProvider } from '@dimensiondev/ui/snap/SnapContext';
import { SnapElementRenderer } from '@dimensiondev/ui/snap/SnapElementRenderer';
import '@dimensiondev/ui/snap/Snap.css';

<SnapContextProvider accent={snap.theme?.accent ?? 'purple'} loading={submitting} onFieldsChange={setFields}>
  <SnapElementRenderer elementId={snap.ui.root} ui={snap.ui} onAction={dispatch} />
</SnapContextProvider>`,
                },
            ],
        },
        {
            slug: 'accent-colors',
            title: 'Accent Colors',
            description:
                'The eight Farcaster Snap accent colours (Rosé Pine), shipped as CSS custom properties in @dimensiondev/ui/snap/Snap.css and consumed through arbitrary-value classes (bg-[var(--snap-palette-blue)] …), so no Tailwind config is required. Light/dark values switch with the theme class.',
            examples: [
                {
                    render: <SnapAccentSwatchDemo />,
                    usage: `import '@dimensiondev/ui/snap/Snap.css';

<span className="bg-[var(--snap-palette-blue)]" />`,
                },
            ],
        },
    ],
};
