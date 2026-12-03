/**
 * Props metadata for key components in the catalog.
 * Generated from TypeScript types or manually curated for the most-used components.
 */

export interface PropMetadata {
    name: string;
    type: string;
    default?: string;
    description: string;
}

export const COMPONENT_PROPS: Record<string, PropMetadata[]> = {
    'action-button': [
        {
            name: 'variant',
            type: '"primary" | "secondary" | "danger" | "success" | "successSoft" | "dangerSoft"',
            default: '"primary"',
            description:
                'Button variant: primary for the main action, secondary for cancel/back, danger/success for solid outcomes, *Soft for tinted prediction buys',
        },
        {
            name: 'size',
            type: '"sm" | "md" | "lg"',
            default: '"md"',
            description: 'Button size: sm (32px) for inline, md (40px) for modals/forms, lg (48px) for sheets',
        },
        {
            name: 'color',
            type: 'string',
            description: 'Optional team/outcome hex fill; readable text colour is computed inside',
        },
        {
            name: 'loading',
            type: 'boolean',
            default: 'false',
            description: 'Shows a spinner next to the label and disables the button',
        },
        {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Disables the button and dims it to 50% opacity',
        },
        {
            name: 'className',
            type: 'string',
            description: 'Additional CSS classes (e.g., "w-auto flex-none" for content width)',
        },
    ],
    'filter-chips': [
        {
            name: 'selected',
            type: 'boolean',
            description: 'Whether the chip is selected (bg-highlight when true)',
        },
        {
            name: 'size',
            type: '"md" | "sm"',
            default: '"md"',
            description: 'md (32px) default; sm (24px) for SourceNav and token switchers',
        },
        {
            name: 'shape',
            type: '"default" | "pill"',
            default: '"default"',
            description: 'pill is a 28px fully-rounded chip for token Feeds/Holders/Transactions',
        },
        {
            name: 'touchTarget',
            type: 'boolean',
            default: 'false',
            description: 'Extends the hit area to 44px tall on mobile without changing the visible chip',
        },
        {
            name: 'component',
            type: 'ElementType',
            description: 'Render as a link (or other element) instead of a button',
        },
    ],
    'icon-button': [
        {
            name: 'icon',
            type: 'ComponentType',
            description: 'Icon component from @dimensiondev/icons',
        },
        {
            name: 'label',
            type: 'ReactNode',
            description: 'Required accessible label shown as a tooltip',
        },
        {
            name: 'size',
            type: '"sm" | "md" | "lg"',
            default: '"md"',
            description: 'Button size: sm (28px/16px), md (32px/20px), lg (36px/24px) box/glyph',
        },
        {
            name: 'shape',
            type: '"square" | "circle"',
            default: '"square"',
            description: 'Button shape: square (rounded) or circle',
        },
        {
            name: 'loading',
            type: 'boolean',
            default: 'false',
            description: 'Swaps the icon for a spinner of the same size',
        },
        {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Disables the button',
        },
    ],
    input: [
        {
            name: 'value',
            type: 'string',
            description: 'Controlled input value',
        },
        {
            name: 'onChange',
            type: '(e: ChangeEvent<HTMLInputElement>) => void',
            description: 'Change event handler',
        },
        {
            name: 'placeholder',
            type: 'string',
            description: 'Placeholder text',
        },
        {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Disables the input',
        },
        {
            name: 'className',
            type: 'string',
            description: 'Additional CSS classes',
        },
    ],
    'form-input': [
        {
            name: 'label',
            type: 'ReactNode',
            description: 'Input label',
        },
        {
            name: 'error',
            type: 'string',
            description: 'Error message shown below the input',
        },
        {
            name: 'helperText',
            type: 'ReactNode',
            description: 'Helper text shown below the input when no error',
        },
        {
            name: 'required',
            type: 'boolean',
            default: 'false',
            description: 'Shows required indicator',
        },
    ],
    'tab-bar': [
        {
            name: 'tabs',
            type: 'Array<{ id: string; label: ReactNode; count?: number }>',
            description: 'Tab items with id, label, and optional count',
        },
        {
            name: 'selectedId',
            type: 'string',
            description: 'Currently selected tab id',
        },
        {
            name: 'onTabChange',
            type: '(id: string) => void',
            description: 'Callback when tab is selected',
        },
        {
            name: 'size',
            type: '"sm" | "md"',
            default: '"md"',
            description: 'Tab size',
        },
    ],
    'underline-tabs': [
        {
            name: 'tabs',
            type: 'Array<{ id: string; label: ReactNode }>',
            description: 'Tab items',
        },
        {
            name: 'selectedId',
            type: 'string',
            description: 'Currently selected tab id',
        },
        {
            name: 'onTabChange',
            type: '(id: string) => void',
            description: 'Callback when tab is selected',
        },
    ],
    tooltip: [
        {
            name: 'content',
            type: 'ReactNode',
            description: 'Tooltip content',
        },
        {
            name: 'placement',
            type: '"top" | "bottom" | "left" | "right"',
            default: '"top"',
            description: 'Tooltip placement',
        },
        {
            name: 'delay',
            type: 'number',
            default: '500',
            description: 'Delay before showing (ms)',
        },
    ],
    modal: [
        {
            name: 'open',
            type: 'boolean',
            description: 'Controls modal visibility',
        },
        {
            name: 'onClose',
            type: '() => void',
            description: 'Called when modal should close',
        },
        {
            name: 'title',
            type: 'ReactNode',
            description: 'Modal title shown in the header',
        },
        {
            name: 'enableClose',
            type: 'boolean',
            default: 'false',
            description: 'Shows close button in title bar',
        },
        {
            name: 'enableBack',
            type: 'boolean',
            default: 'false',
            description: 'Shows back button in title bar',
        },
        {
            name: 'size',
            type: '"sm" | "md" | "lg"',
            default: '"md"',
            description: 'Modal width',
        },
    ],
    badge: [
        {
            name: 'tone',
            type: '"neutral" | "highlight" | "success" | "danger" | "warn"',
            default: '"neutral"',
            description: 'Badge color tone',
        },
        {
            name: 'variant',
            type: '"soft" | "solid"',
            default: '"soft"',
            description: 'Soft (tinted background) or solid (filled)',
        },
        {
            name: 'size',
            type: '"sm" | "md" | "circle" | "new" | "percent"',
            default: '"md"',
            description: 'Badge size: sm/md text labels, circle icon, new pill, percent cell',
        },
        {
            name: 'color',
            type: 'string',
            description: 'Optional team/outcome hex fill; readable text colour is computed inside',
        },
    ],
    field: [
        {
            name: 'invalid',
            type: 'boolean',
            default: 'false',
            description:
                'Marks the control invalid; read it with useField().invalid and set aria-invalid on the control',
        },
        {
            name: 'id',
            type: 'string',
            default: 'useId()',
            description:
                'Base id: the control uses it as its id, and the description and error get the id plus a -description or -error suffix',
        },
        {
            name: 'className',
            type: 'string',
            default: '"grid gap-2"',
            description: 'Classes merged onto the wrapper element',
        },
        {
            name: 'useField()',
            type: '{ id, descriptionId, errorId, invalid }',
            description:
                'Hook for the control. Outside a Field every id is undefined and invalid is false. Add descriptionId and errorId to aria-describedby',
        },
        {
            name: 'FieldLabel',
            type: 'label props',
            description: 'htmlFor defaults to the Field id',
        },
        {
            name: 'FieldDescription',
            type: 'p props',
            description: 'Helper text in text-second text-sm, carries descriptionId',
        },
        {
            name: 'FieldError',
            type: 'p props',
            description: 'role="alert" text in the danger colour, carries errorId; renders nothing without children',
        },
    ],
};
