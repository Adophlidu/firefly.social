import type { CatalogCategory } from '#/catalog/types.js';
import { ResizableDividerDemo } from '#/components/catalog/foundation/layout/ResizableDividerDemo.js';

export const layoutCategory: CatalogCategory = {
    slug: 'layout',
    section: 'foundation',
    label: 'Layout',
    description: 'Split-pane and layout primitives.',
    entries: [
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
