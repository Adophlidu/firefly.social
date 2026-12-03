/**
 * Anatomy of compound components: the parts, in nesting order, and the code that composes them.
 * Rendered as the "Anatomy" section of a component page and in its Markdown.
 */
interface AnatomyPart {
    /** Exported name, e.g. `AlertTitle`. */
    name: string;
    description: string;
}

export interface ComponentAnatomy {
    description?: string;
    parts: AnatomyPart[];
    /** Skeleton of how the parts nest. Placeholder content only: the real example is above. */
    code: string;
}

export const COMPONENT_ANATOMY: Record<string, ComponentAnatomy> = {
    alert: {
        description:
            'Alert is a grid. An icon, when present, takes the first column, the title and description stack in the text column, and an action takes the last column (from 480px; below that it wraps under the text). Parts find each other through `data-slot` attributes, so they must be direct children of `Alert`.',
        parts: [
            { name: 'Alert', description: 'The container: `role="alert"`, border and tone from `variant`.' },
            { name: 'svg (icon)', description: 'Optional leading icon, a direct child. Takes the tone colour.' },
            { name: 'AlertTitle', description: 'The bold one-line heading. Takes the tone colour on warn and danger.' },
            { name: 'AlertDescription', description: 'Supporting text under the title, in `text-second`.' },
            { name: 'AlertAction', description: 'Optional right-hand slot for buttons or links.' },
        ],
        code: `<Alert variant="warn">
    <WarningIcon />
    <AlertTitle>Title</AlertTitle>
    <AlertDescription>Description</AlertDescription>
    <AlertAction>
        <ActionButton variant="secondary" size="sm">Action</ActionButton>
    </AlertAction>
</Alert>`,
    },
    field: {
        description:
            'Field creates one id and shares it with its children through context. It renders no control: the control reads the ids with `useField()` and puts them on itself (`FormInput` and `FormTextarea` already do). `FormField` is the react-hook-form adapter: it renders the label, description and error around your control and derives `invalid` from the form state.',
        parts: [
            {
                name: 'Field',
                description: 'The wrapper (`grid gap-2`). Generates the id and carries the `invalid` state.',
            },
            { name: 'FieldLabel', description: 'A `<label>` whose `htmlFor` is the shared id.' },
            {
                name: 'control',
                description:
                    'Any input, `Select`, `Checkbox`… Calls `useField()` and sets `id`, `aria-describedby` and `aria-invalid`.',
            },
            { name: 'FieldDescription', description: 'Help text with the id `descriptionId`.' },
            {
                name: 'FieldError',
                description: '`role="alert"` text with the id `errorId`. Renders nothing while it has no children.',
            },
        ],
        code: `<Field invalid={!!error}>
    <FieldLabel>Label</FieldLabel>
    <Control /> {/* reads useField(): id, descriptionId, errorId, invalid */}
    <FieldDescription>Description</FieldDescription>
    <FieldError>{error}</FieldError>
</Field>`,
    },
    popover: {
        parts: [
            {
                name: 'PopoverRoot',
                description: 'Holds the open state (controlled with `open` / `onOpenChange`, or uncontrolled).',
            },
            {
                name: 'PopoverTrigger',
                description: 'The element that toggles it. Use `asChild` to render your own button.',
            },
            {
                name: 'PopoverAnchor',
                description: 'Optional: anchors the content to another element than the trigger.',
            },
            { name: 'PopoverContent', description: 'The panel, rendered in a portal with side and alignment props.' },
        ],
        code: `<PopoverRoot>
    <PopoverTrigger asChild>
        <ActionButton enableDefault>Open</ActionButton>
    </PopoverTrigger>
    <PopoverContent>…</PopoverContent>
</PopoverRoot>`,
    },
    select: {
        parts: [
            { name: 'SelectRoot', description: 'Holds the value (`value` / `onValueChange`, or `defaultValue`).' },
            { name: 'SelectTrigger', description: 'The button that opens the list. Size it with `className`.' },
            { name: 'SelectValue', description: 'Shows the selected item, or the `placeholder`.' },
            { name: 'SelectContent', description: 'The list, rendered in a portal.' },
            { name: 'SelectGroup / SelectLabel', description: 'Optional: a titled group of items.' },
            { name: 'SelectItem', description: 'One option. `value` must not be an empty string.' },
            { name: 'SelectSeparator', description: 'A divider between groups.' },
        ],
        code: `<SelectRoot>
    <SelectTrigger>
        <SelectValue placeholder="Pick one" />
    </SelectTrigger>
    <SelectContent>
        <SelectGroup>
            <SelectLabel>Group</SelectLabel>
            <SelectItem value="a">A</SelectItem>
        </SelectGroup>
    </SelectContent>
</SelectRoot>`,
    },
    'radio-group': {
        parts: [
            {
                name: 'RadioGroup',
                description: 'The `radiogroup`; holds `value` / `defaultValue` and arrow-key navigation.',
            },
            {
                name: 'RadioGroupItem',
                description: 'One radio. Pair it with a `<label htmlFor>` that points at its `id`.',
            },
        ],
        code: `<RadioGroup defaultValue="a">
    <RadioGroupItem value="a" id="a" />
    <label htmlFor="a">A</label>
</RadioGroup>`,
    },
    'dropdown-menu': {
        parts: [
            { name: 'DropdownMenuRoot', description: 'Holds the open state.' },
            {
                name: 'DropdownMenuTrigger',
                description: 'The element that opens the menu. Use `asChild` for your own button.',
            },
            { name: 'DropdownMenuContent', description: 'The menu panel, rendered in a portal.' },
            {
                name: 'DropdownMenuLabel / DropdownMenuSeparator',
                description: 'A heading for a group of items, and a divider.',
            },
            { name: 'DropdownMenuGroup', description: 'Groups related items for assistive technology.' },
            { name: 'DropdownMenuItem', description: 'An action. Add `DropdownMenuShortcut` for a key hint.' },
            { name: 'DropdownMenuCheckboxItem', description: 'A toggle item with `checked` / `onCheckedChange`.' },
            { name: 'DropdownMenuRadioGroup / DropdownMenuRadioItem', description: 'A single-choice set of items.' },
            {
                name: 'DropdownMenuSub / SubTrigger / SubContent',
                description: 'A nested menu; wrap the sub content in `DropdownMenuPortal`.',
            },
        ],
        code: `<DropdownMenuRoot>
    <DropdownMenuTrigger asChild>
        <ActionButton enableDefault>Open</ActionButton>
    </DropdownMenuTrigger>
    <DropdownMenuContent>
        <DropdownMenuLabel>Label</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem>Item</DropdownMenuItem>
    </DropdownMenuContent>
</DropdownMenuRoot>`,
    },
};
