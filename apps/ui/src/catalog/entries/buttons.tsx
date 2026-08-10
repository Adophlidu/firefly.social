import '@dimensiondev/ui/Tooltip.css';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';

import type { CatalogCategory } from '#/catalog/types.js';
import { IconButtonDemo } from '#/components/catalog/IconButtonDemo.js';
import { CheckIcon, CloseIcon, CopyIcon } from '#/components/catalog/real-icons.js';
import { Swatch } from '#/components/catalog/Swatch.js';

export const buttonsCategory: CatalogCategory = {
    slug: 'buttons',
    label: 'Buttons & Actions',
    description: 'Buttons, clickable areas, and copy/remove actions.',
    entries: [
        {
            slug: 'action-button',
            title: 'Action Button',
            description:
                'Live @dimensiondev/ui/ActionButton — full-width buttons used for primary flows and confirmations.',
            render: (
                <>
                    <Swatch label="primary">
                        <ActionButton variant="primary">Continue</ActionButton>
                    </Swatch>
                    <Swatch label="secondary">
                        <ActionButton variant="secondary">Cancel</ActionButton>
                    </Swatch>
                    <Swatch label="danger">
                        <ActionButton variant="danger">Delete</ActionButton>
                    </Swatch>
                    <Swatch label="disabled">
                        <ActionButton variant="primary" disabled>
                            Continue
                        </ActionButton>
                    </Swatch>
                </>
            ),
            usage: `import { ActionButton } from '@dimensiondev/ui/ActionButton';

<ActionButton variant="primary">Continue</ActionButton>
<ActionButton variant="secondary">Cancel</ActionButton>
<ActionButton variant="danger">Delete</ActionButton>
<ActionButton variant="primary" disabled>
  Continue
</ActionButton>`,
        },
        {
            slug: 'icon-button',
            title: 'Icon Button',
            description: 'Live @dimensiondev/ui/IconButton — wraps an icon in a hoverable, tooltip-carrying button.',
            render: (
                <>
                    <Swatch label="default">
                        <IconButtonDemo variant="close" />
                    </Swatch>
                    <Swatch label="back">
                        <IconButtonDemo variant="back" />
                    </Swatch>
                    <Swatch label="disabled">
                        <IconButtonDemo variant="disabled" />
                    </Swatch>
                </>
            ),
            usage: `import { IconButton } from '@dimensiondev/ui/IconButton';

<IconButton tooltip="Close" aria-label="Close">
  <CloseIcon className="size-6 text-main" />
</IconButton>`,
        },
        {
            slug: 'clickable-button',
            title: 'Clickable Button',
            description:
                'Live @dimensiondev/ui/ClickableButton — bare button primitive other buttons are built on top of.',
            render: (
                <>
                    <Swatch label="default">
                        <ClickableButton className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
                            Action
                        </ClickableButton>
                    </Swatch>
                    <Swatch label="loading">
                        <ClickableButton
                            loading
                            className="rounded-lg border border-line px-4 py-2 text-sm font-medium"
                        >
                            Action
                        </ClickableButton>
                    </Swatch>
                    <Swatch label="disabled">
                        <ClickableButton
                            disabled
                            className="rounded-lg border border-line px-4 py-2 text-sm font-medium"
                        >
                            Action
                        </ClickableButton>
                    </Swatch>
                </>
            ),
            usage: `import { ClickableButton } from '@dimensiondev/ui/ClickableButton';

<ClickableButton className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
  Action
</ClickableButton>
<ClickableButton loading className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
  Action
</ClickableButton>
<ClickableButton disabled className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
  Action
</ClickableButton>`,
        },
        {
            slug: 'copy-text-button',
            title: 'Copy Text Button',
            description:
                'Static style reference only. Toggles from the copy icon to a text-highlight check after copying.',
            render: (
                <>
                    <Swatch label="idle">
                        <button className="p-1" aria-label="Copy">
                            <CopyIcon className="size-3.5" />
                        </button>
                    </Swatch>
                    <Swatch label="copied">
                        <button className="p-1" aria-label="Copied">
                            <CheckIcon className="size-3.5 text-highlight" />
                        </button>
                    </Swatch>
                </>
            ),
            usage: `<button className="p-1" aria-label="Copy">
  <CopyIcon className="size-3.5" />
</button>
<button className="p-1" aria-label="Copied">
  <CheckIcon className="size-3.5 text-highlight" />
</button>`,
        },
        {
            slug: 'remove-button',
            title: 'Remove Button',
            description:
                'Static style reference only. A CloseButton wrapped in a circular bg-gray-500 chip — shown on hover over removable items.',
            render: (
                <Swatch label="default">
                    <button
                        className="inline-flex size-6 items-center justify-center rounded-full bg-gray-500"
                        aria-label="Remove"
                    >
                        <CloseIcon className="size-4 text-white" />
                    </button>
                </Swatch>
            ),
            usage: `<button className="inline-flex size-6 items-center justify-center rounded-full bg-gray-500" aria-label="Remove">
  <CloseIcon className="size-4 text-white" />
</button>`,
        },
    ],
};
