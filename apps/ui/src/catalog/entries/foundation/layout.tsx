import type { CatalogCategory } from '#/catalog/types.js';
import {
    CardSurfaceInteractiveDemo,
    CardSurfaceLinkDemo,
    CardSurfacePendingDemo,
    CardSurfaceStaticDemo,
} from '#/components/catalog/foundation/layout/CardSurfaceDemo.js';
import { ResizableDividerDemo } from '#/components/catalog/foundation/layout/ResizableDividerDemo.js';

export const layoutCategory: CatalogCategory = {
    slug: 'layout',
    section: 'foundation',
    label: 'Layout',
    description: 'Split-pane, surface and layout primitives.',
    entries: [
        {
            slug: 'card-surface',
            title: 'Card Surface',
            description:
                'Live @dimensiondev/ui/CardSurface — the bordered, rounded surface behind every chat entity card. Owns the border, background, hover lift and default chat max width (`max-w-md`); pass `fullWidth` to stretch, and spacing through className.',
            examples: [
                {
                    description: 'Default: a plain div with no hover state.',
                    render: <CardSurfaceStaticDemo />,
                    usage: `import { CardSurface } from '@dimensiondev/ui/CardSurface';

<CardSurface className="p-3">…</CardSurface>`,
                },
                {
                    description: 'href renders an external link (new tab) and turns on the hover lift.',
                    render: <CardSurfaceLinkDemo />,
                    usage: `<CardSurface href={data.href} className="my-4 p-3">…</CardSurface>`,
                },
                {
                    description: 'interactive adds the hover lift to a div whose children handle clicks.',
                    render: <CardSurfaceInteractiveDemo />,
                    usage: `<CardSurface interactive={!expired} className="relative max-w-xs">…</CardSurface>`,
                },
                {
                    description: 'pending pulses the surface while a skeleton is shown.',
                    render: <CardSurfacePendingDemo />,
                    usage: `<CardSurface pending className="my-4 p-3">…</CardSurface>`,
                },
            ],
        },
        {
            slug: 'resizable-divider',
            title: 'Resizable Divider',
            description:
                'Live @dimensiondev/ui/ResizableDivider — vertical drag handle for a horizontal split pane. Drag to resize the demo panels.',
            examples: [
                {
                    render: <ResizableDividerDemo />,
                    usage: `import { ResizableDivider } from '@dimensiondev/ui/ResizableDivider';

const [leftWidth, setLeftWidth] = useState(240);

<div className="flex">
  <div style={{ width: leftWidth }}>Left</div>
  <ResizableDivider onResize={(delta) => setLeftWidth((width) => width + delta)} />
  <div className="flex-1">Right</div>
</div>`,
                },
            ],
        },
    ],
};
