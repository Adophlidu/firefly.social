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
            type: '"primary" | "secondary" | "ghost" | "danger" | "success" | "successSoft" | "dangerSoft" | "soft" | "neutral" | "draw"',
            default: '"primary"',
            description:
                'Button variant: primary for the main action, secondary for cancel/back, danger/success for solid outcomes, *Soft for tinted prediction buys, soft for team-tint chips, draw/neutral for gray sport chips',
        },
        {
            name: 'size',
            type: '"sm" | "md" | "lg" | "buy" | "buyLg" | "sport" | "sportChip" | "compact" | "pill" | "nav" | "outcome"',
            default: '"md"',
            description:
                'sm (32px inline); md (40px); lg (48px); buy / buyLg prediction buys; sport / sportChip / outcome sport chips; compact claim/sell; pill token perps; nav View More',
        },
        {
            name: 'color',
            type: 'string',
            description:
                'Optional team/outcome hex fill; with soft, a tint is applied. Readable text colour is computed inside',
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
            name: 'gap',
            type: '"default" | "loose"',
            default: '"default"',
            description:
                'FilterChips strip spacing: default gap-2 (8px); loose gap-x-2 space-x-2 (16px, CommunityTypeTab)',
        },
        {
            name: 'animated',
            type: 'boolean',
            default: 'true',
            description:
                'FilterChips: the selected block travels between chips as a stretched bubble instead of switching in place; engages only while exactly one chip is selected',
        },
        {
            name: 'selected',
            type: 'boolean',
            description: 'Whether the chip is selected (bg-highlight when true)',
        },
        {
            name: 'shape',
            type: '"default" | "pill"',
            default: '"default"',
            description:
                'default is h-8 rounded-md px-3 text-xs (selected adds font-bold); pill is a 28px fully-rounded chip (h-7 rounded-full)',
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
    'color-initial': [
        {
            name: 'label',
            type: 'string',
            description: 'Logo alt text and source of the visible initial',
        },
        {
            name: 'color',
            type: 'string',
            description: 'Team/brand hex fill when there is no logo',
        },
        {
            name: 'logo',
            type: 'string | null',
            description: 'Optional logo URL; when set, the initial is hidden',
        },
        {
            name: 'fallbackColor',
            type: 'string',
            default: '"#666666"',
            description: 'Fallback fill when color is missing or not a hex',
        },
        {
            name: 'initialLength',
            type: 'number',
            default: '1',
            description: 'How many characters of label to show when there is no logo',
        },
        {
            name: 'logoScale',
            type: 'number',
            default: '1',
            description: 'Logo scale relative to the box (0–1); 0.6 for SportTeamDisplay',
        },
        {
            name: 'tintLogoBackground',
            type: 'boolean',
            default: 'false',
            description: 'When a logo is shown, layer a low-opacity team colour tint over the logo container',
        },
        {
            name: 'onLogoError',
            type: '() => void',
            description: 'Called if the logo image fails to load',
        },
        {
            name: 'uppercase',
            type: 'boolean',
            default: 'false',
            description: 'When true, uppercases the visible initial(s); default keeps raw characters',
        },
        {
            name: 'ImageComponent',
            type: 'ComponentType<{ src; alt; className? }>',
            description: 'Optional image element (e.g. Next Image with fallback="square")',
        },
    ],
    'chart-odds-pill': [
        {
            name: 'name',
            type: 'string',
            description: 'Outcome / team name (truncated at 6.5rem)',
        },
        {
            name: 'odds',
            type: 'string',
            description: 'Odds / percent line under the name',
        },
        {
            name: 'color',
            type: 'string',
            description: 'Team / outcome hex fill; readable text colour is computed inside',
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
        {
            name: 'touchTarget',
            type: 'boolean | "compact"',
            description:
                'Below md, stretches the hit area to at least 44×44 (compact: 32×32) without changing the visible box',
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
            name: 'name',
            type: 'FieldPath<TFieldValues>',
            description: 'Name of the react-hook-form field; registered on the surrounding FormProvider',
        },
        {
            name: 'options',
            type: 'RegisterOptions',
            description: 'Validation and transform options passed to register(name, options)',
        },
        {
            name: 'id',
            type: 'string',
            default: 'Field id',
            description: 'Control id. Inside a Field it defaults to the Field id so FieldLabel htmlFor matches',
        },
        {
            name: 'aria-describedby',
            type: 'string',
            description:
                'Your own ids, kept as given; inside a Field the description id, and the error id while invalid, are appended',
        },
        {
            name: 'aria-invalid',
            type: 'boolean',
            description: 'Set automatically while the field has an error or the surrounding Field is invalid',
        },
        {
            name: 'className',
            type: 'string',
            description:
                'Merged onto the input skin: bg-bg fill, no resting border, h-12 px-4 text-base; the border turns danger while invalid',
        },
        {
            name: 'FormField',
            type: '{ name, label?, labelClassName?, description?, error?, ...FieldProps }',
            description:
                'react-hook-form adapter for Field: derives invalid and the error message from the form state of name. Pass error to replace the default FieldError, for example with ErrorMessage',
        },
        {
            name: 'FormInputContainer',
            type: '{ name, maxLength?, isLoading? }',
            description: 'Wrapper that shows a length counter once the value exceeds maxLength, or a loading icon',
        },
    ],
    'form-textarea': [
        {
            name: 'name',
            type: 'FieldPath<TFieldValues>',
            description: 'Name of the react-hook-form field; registered on the surrounding FormProvider',
        },
        {
            name: 'options',
            type: 'RegisterOptions',
            description: 'Validation and transform options passed to register(name, options)',
        },
        {
            name: 'placeholder',
            type: 'ReactNode',
            description: 'Rendered as an overlay that hides once a value is entered, so it can hold markup',
        },
        {
            name: 'id',
            type: 'string',
            default: 'Field id',
            description: 'Control id. Inside a Field it defaults to the Field id so FieldLabel htmlFor matches',
        },
        {
            name: 'aria-describedby',
            type: 'string',
            description:
                'Your own ids, kept as given; inside a Field the description id, and the error id while invalid, are appended',
        },
        {
            name: 'className',
            type: 'string',
            description: 'Merged onto the textarea skin; the border turns danger while invalid',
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
    tabs: [
        {
            name: 'value',
            type: 'T',
            description: 'Currently selected tab value',
        },
        {
            name: 'onChange',
            type: '(value: T) => void',
            description:
                'Called when a tab is selected; pass a no-op when Tab uses component={Link} and navigation owns the value',
        },
        {
            name: 'variant',
            type: '"solid" | "subtle" | "filled"',
            default: '"solid"',
            description:
                'solid: segmented control with a track; subtle: bordered pills; filled: solid selected pill with no track (h-9 px-3 text-sm, inline-flex gap-1.5 for icon/suffix children)',
        },
        {
            name: 'Tab.value',
            type: 'string',
            description: 'Value for this tab item; matched against Tabs value',
        },
        {
            name: 'Tab.component',
            type: 'ElementType',
            description: 'Element to render as, such as an app Link; defaults to a',
        },
        {
            name: 'Tab.disabled',
            type: 'boolean',
            default: 'false',
            description: 'Dims the tab and ignores selection',
        },
        {
            name: 'Tab.onReselect',
            type: '() => void',
            description: 'Runs when the active tab is clicked again; defaults to scrolling its list to the top',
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
            description: 'Called when the modal should close (close button, backdrop click)',
        },
        {
            name: 'onExited',
            type: '() => void',
            description: 'Fires once the leave transition has finished and the focus trap has let go',
        },
        {
            name: 'title',
            type: 'ReactNode',
            description:
                'Renders the standard layout: ModalPanel > ModalHeader (ModalTitle) + ModalBody around children. Leave it out to render children as they are and compose ModalPanel, ModalHeader, ModalBody and ModalFooter yourself',
        },
        {
            name: 'titleActions',
            type: 'ReactNode',
            description: 'Rendered at the right end of the title bar',
        },
        {
            name: 'enableClose',
            type: 'boolean',
            default: 'false',
            description: 'Shows close button in title bar; Escape presses it',
        },
        {
            name: 'enableBack',
            type: 'boolean',
            default: 'false',
            description:
                'Shows back button in title bar (with onBack); Escape presses it when there is no close button',
        },
        {
            name: 'onBack',
            type: '() => void',
            description: 'Called by the back button',
        },
        {
            name: 'size',
            type: '"xs" | "sm" | "md" | "lg"',
            description: 'Panel width: xs 355px, sm 400px, md 485px, lg 520px; unset keeps the content width',
        },
        {
            name: 'enableBackdrop',
            type: 'boolean',
            default: 'true',
            description: 'Renders the dimmed backdrop',
        },
        {
            name: 'disableBackdropClose',
            type: 'boolean',
            default: 'false',
            description: 'Backdrop clicks no longer call onClose',
        },
        {
            name: 'disableDialogClose',
            type: 'boolean',
            default: 'true',
            description:
                "Keeps headlessui's own onClose (Escape, clicks outside the panel) disabled; Escape still presses the title's close or back button",
        },
        {
            name: 'hidden',
            type: 'boolean',
            default: 'false',
            description: 'Keeps the modal mounted but invisible even when it is the top of the stack',
        },
        {
            name: 'lockScroll',
            type: 'boolean',
            default: 'true',
            description: 'Locks body scroll while open; turn off over window-scroll virtual lists',
        },
        {
            name: 'className',
            type: 'string',
            description: 'Class name for the ModalPanel (only with title)',
        },
        {
            name: 'titleClassName',
            type: 'string',
            description: 'Class name for the ModalTitle (only with title)',
        },
        {
            name: 'panelClassName',
            type: 'string',
            description: 'Class name for the ModalBody (only with title)',
        },
        {
            name: 'dialogClassName',
            type: 'string',
            description: 'Class name for the headlessui Dialog root',
        },
        {
            name: 'dialogPanelClassName',
            type: 'string',
            description: 'Class name for the container that centres the panel',
        },
    ],
    'bottom-sheet': [
        {
            name: 'open',
            type: 'boolean',
            description: 'Controls visibility',
        },
        {
            name: 'onClose',
            type: '() => void',
            description: 'Called by backdrop click and Escape',
        },
        {
            name: 'enableBackdrop',
            type: 'boolean',
            default: 'true',
            description: 'Renders the dimmed backdrop',
        },
        {
            name: 'enableOverflow',
            type: 'boolean',
            default: 'true',
            description: 'When false, drops the sheet body max-height / overflow clip',
        },
        {
            name: 'hiddenTopLine',
            type: 'boolean',
            default: 'false',
            description: 'Hides the drag handle',
        },
        {
            name: 'dialogPanelClassName',
            type: 'string',
            description: 'Class on the Dialog.Panel surface',
        },
        {
            name: 'modal',
            type: 'boolean',
            default: 'true',
            description:
                'When false, skips Dialog inert, body scroll-lock and focus trap (menu sheets); backdrop and Escape still dismiss',
        },
    ],
    'responsive-modal': [
        {
            name: 'open',
            type: 'boolean',
            description: 'Controls visibility on both breakpoints',
        },
        {
            name: 'onClose',
            type: '() => void',
            description: 'Called by desktop close, sheet backdrop / Escape, and optional sheet back flows that dismiss',
        },
        {
            name: 'title',
            type: 'ReactNode',
            description: 'Required heading for both the desktop Modal and the sheet ModalTitle',
        },
        {
            name: 'enableClose',
            type: 'boolean',
            default: 'true',
            description: 'Desktop title-bar close only; the sheet never shows close (handle + backdrop dismiss)',
        },
        {
            name: 'enableBack',
            type: 'boolean',
            default: 'false',
            description: 'Shows back on both breakpoints for multi-step flows',
        },
        {
            name: 'onBack',
            type: '() => void',
            description: 'Called by the back button',
        },
        {
            name: 'size',
            type: '"xs" | "sm" | "md" | "lg"',
            description: 'Desktop Modal panel width',
        },
        {
            name: 'sheetClassName',
            type: 'string',
            description: 'BottomSheet dialogPanelClassName',
        },
        {
            name: 'sheetTitleClassName',
            type: 'string',
            description: 'Class on the sheet ModalTitle',
        },
        {
            name: 'sheetBodyClassName',
            type: 'string',
            description: 'Class on the sheet body wrapper around children',
        },
        {
            name: 'sheetContentClassName',
            type: 'string',
            description: 'Class on the flex column wrapping sheet title + body (height / overflow)',
        },
        {
            name: 'enableOverflow',
            type: 'boolean',
            description: 'Forwarded to BottomSheet; desktop ignores it',
        },
    ],
    'modal-parts': [
        {
            name: 'ModalPanel size',
            type: '"xs" | "sm" | "md" | "lg"',
            description: 'Panel width: xs 355px, sm 400px, md 485px, lg 520px; unset keeps the content width',
        },
        {
            name: 'ModalPanel onClick',
            type: 'MouseEventHandler',
            default: 'stopPropagation',
            description: 'Clicks stop at the panel so they never reach the backdrop',
        },
        {
            name: 'ModalHeader showHandle',
            type: 'boolean',
            default: 'true',
            description: 'Shows the bottom-sheet drag handle above the content, below md only',
        },
        {
            name: 'className',
            type: 'string',
            description:
                'On ModalPanel, ModalHeader and ModalFooter, merged over the defaults; other div props pass through',
        },
    ],
    'modal-title': [
        {
            name: 'title',
            type: 'ReactNode',
            description: 'The heading. children work too, for composing it from parts',
        },
        {
            name: 'actions',
            type: 'ReactNode',
            description: 'Rendered at the right end of the bar',
        },
        {
            name: 'wideActions',
            type: 'boolean',
            default: 'false',
            description: 'Lets actions grow past the 32px slot, for more than one button',
        },
        {
            name: 'enableClose',
            type: 'boolean',
            default: 'true',
            description: 'Shows the close button; Escape in the enclosing Modal presses it',
        },
        {
            name: 'enableBack',
            type: 'boolean',
            default: 'false',
            description: 'Shows the back button when there is no close button',
        },
        {
            name: 'buttonDisabled',
            type: 'boolean',
            default: 'false',
            description: 'Disables the button and the Escape shortcut',
        },
        {
            name: 'onClose',
            type: '() => void',
            description: 'Called by the close button',
        },
        {
            name: 'onBack',
            type: '() => void',
            description: 'Called by the back button',
        },
    ],
    'modal-body': [
        {
            name: 'className',
            type: 'string',
            default: '"p-6 pt-0"',
            description: 'Merged over the default padding; other div props are passed through',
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
            type: '"sm" | "md" | "circle" | "new" | "percent" | "label"',
            default: '"md"',
            description:
                'Badge size: sm/md text labels, circle icon, new HomeTab pill, percent cell, label (16px PredictionMarketMeta NEW)',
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
