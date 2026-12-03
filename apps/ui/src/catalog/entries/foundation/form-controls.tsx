import '@dimensiondev/ui/Tooltip.css';

import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { FormErrorText } from '@dimensiondev/ui/FormErrorText';
import { inputFieldClassName } from '@dimensiondev/ui/Input';
import { SettingRow } from '@dimensiondev/ui/SettingRow';

import type { CatalogCategory } from '#/catalog/types.js';
import { CheckboxDemo, CheckboxIndeterminateDemo } from '#/components/catalog/foundation/form-controls/CheckboxDemo.js';
import { DatePickerDemo } from '#/components/catalog/foundation/form-controls/DatePickerDemo.js';
import { EmojiPickerDemo } from '#/components/catalog/foundation/form-controls/EmojiPickerDemo.js';
import { ErrorMessageDemo } from '#/components/catalog/foundation/form-controls/ErrorMessageDemo.js';
import {
    FieldCheckboxDemo,
    FieldDefaultDemo,
    FieldDescriptionDemo,
    FieldErrorDemo,
    FieldSelectDemo,
} from '#/components/catalog/foundation/form-controls/FieldDemo.js';
import {
    FormFieldInputDemo,
    FormFieldTextareaDemo,
} from '#/components/catalog/foundation/form-controls/FormFieldDemo.js';
import { FormInputDemo } from '#/components/catalog/foundation/form-controls/FormInputDemo.js';
import { FormTextareaDemo } from '#/components/catalog/foundation/form-controls/FormTextareaDemo.js';
import { GifPickerDemo } from '#/components/catalog/foundation/form-controls/GifPickerDemo.js';
import { InputDemo } from '#/components/catalog/foundation/form-controls/InputDemo.js';
import { NumberSelectorDemo } from '#/components/catalog/foundation/form-controls/NumberSelectorDemo.js';
import { RadioGroupDemo } from '#/components/catalog/foundation/form-controls/RadioGroupDemo.js';
import { SelectDemo } from '#/components/catalog/foundation/form-controls/SelectDemo.js';
import { SwitchDemo } from '#/components/catalog/foundation/form-controls/SwitchDemo.js';
import { ThemeOptionCardDemo } from '#/components/catalog/foundation/form-controls/ThemeOptionCardDemo.js';
import { TimePickerDemo } from '#/components/catalog/foundation/form-controls/TimePickerDemo.js';
import { TypeFilterDemo } from '#/components/catalog/foundation/form-controls/TypeFilterDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const formControlsCategory: CatalogCategory = {
    slug: 'form-controls',
    section: 'foundation',
    label: 'Form Controls',
    description: 'Inputs, switches, theme cards, time, date, emoji, and GIF pickers.',
    entries: [
        {
            slug: 'switch',
            title: 'Switch',
            description:
                'Live @dimensiondev/ui/Switch — bg-second (off) / data-[checked]:bg-highlight (on), in three sizes. tone="none" drops the built-in palette so className owns the track colour, and thumbClassName reaches the thumb. Click to toggle.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="md">
                                <SwitchDemo size="md" />
                            </Swatch>
                            <Swatch label="sm">
                                <SwitchDemo size="sm" />
                            </Swatch>
                            <Swatch label="lg">
                                <SwitchDemo size="lg" />
                            </Swatch>
                            <Swatch label="loading">
                                <SwitchDemo size="md" loading />
                            </Swatch>
                        </>
                    ),
                    usage: `import { Switch } from '@dimensiondev/ui/Switch';

<Switch size="md" checked={checked} onChange={setChecked} />
<Switch size="sm" checked={checked} onChange={setChecked} />
<Switch size="lg" checked={checked} onChange={setChecked} />
<Switch size="md" checked={checked} onChange={setChecked} loading />`,
                },
                {
                    render: (
                        <>
                            <Swatch label='tone="none" — lg'>
                                <SwitchDemo
                                    size="lg"
                                    tone="none"
                                    className="cursor-pointer bg-third data-[checked]:bg-main"
                                    thumbClassName="shadow-sm"
                                />
                            </Swatch>
                            <Swatch label='tone="none" — md, 14px thumb'>
                                <SwitchDemo
                                    size="md"
                                    tone="none"
                                    className="cursor-pointer bg-third data-[checked]:bg-highlight"
                                    thumbClassName="!size-[14px] group-data-[checked]:!translate-x-[26px]"
                                />
                            </Swatch>
                        </>
                    ),
                    usage: `<Switch
  size="lg"
  tone="none"
  className="cursor-pointer bg-third data-[checked]:bg-main"
  thumbClassName="shadow-sm"
  checked={checked}
  onChange={setChecked}
/>

// thumbClassName is appended after the size preset, so geometry overrides
// need the \`!\` modifier to beat it deterministically.
<Switch
  size="md"
  tone="none"
  className="cursor-pointer bg-third data-[checked]:bg-highlight"
  thumbClassName="!size-[14px] group-data-[checked]:!translate-x-[26px]"
  checked={checked}
  onChange={setChecked}
/>`,
                },
            ],
        },
        {
            slug: 'setting-row',
            title: 'Setting Row',
            description:
                'Live @dimensiondev/ui/SettingRow — one settings line: bold title and a text-second description on the left (min-w-0 flex-1, wrapping freely, never truncated), the control on the right (shrink-0, vertically centred). Use it for every switch, checkbox or button row in settings so a long description wraps instead of being cut off next to the control on narrow screens (#11852).',
            examples: [
                {
                    render: (
                        <div className="w-full max-w-[343px]">
                            <SettingRow
                                title="Likes"
                                description="Get notified when someone likes your post, so you never miss important reactions from the people you follow."
                                control={<SwitchDemo size="md" />}
                            />
                        </div>
                    ),
                    usage: `import { SettingRow } from '@dimensiondev/ui/SettingRow';

<SettingRow
  title={<Trans>Likes</Trans>}
  description={<Trans>firefly.eth liked your tips</Trans>}
  control={<Switch checked={checked} onChange={setChecked} />}
/>`,
                },
            ],
        },
        {
            slug: 'select',
            title: 'Select',
            description:
                'Live @dimensiondev/ui/Select — dropdown select control built on Radix UI. Keyboard accessible with arrow keys and type-ahead search.',
            examples: [
                {
                    render: <SelectDemo />,
                    usage: `import {
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectLabel,
  SelectItem,
  SelectSeparator,
} from '@dimensiondev/ui/Select';

<SelectRoot>
  <SelectTrigger className="w-[180px]">
    <SelectValue placeholder="Select a fruit" />
  </SelectTrigger>
  <SelectContent>
    <SelectGroup>
      <SelectLabel>Fruits</SelectLabel>
      <SelectItem value="apple">Apple</SelectItem>
      <SelectItem value="banana">Banana</SelectItem>
    </SelectGroup>
  </SelectContent>
</SelectRoot>`,
                },
            ],
        },
        {
            slug: 'radio-group',
            title: 'Radio Group',
            description:
                'Live @dimensiondev/ui/RadioGroup — radio button group built on Radix UI. Single-selection with keyboard navigation using arrow keys.',
            examples: [
                {
                    render: <RadioGroupDemo />,
                    usage: `import { RadioGroup, RadioGroupItem } from '@dimensiondev/ui/RadioGroup';

<RadioGroup defaultValue="comfortable">
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="default" id="r1" />
    <label htmlFor="r1">Default</label>
  </div>
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="comfortable" id="r2" />
    <label htmlFor="r2">Comfortable</label>
  </div>
</RadioGroup>`,
                },
            ],
        },
        {
            slug: 'checkbox',
            title: 'Checkbox',
            description:
                'Live @dimensiondev/ui/Checkbox — square checkbox control built on Radix UI. Supports checked, unchecked, and indeterminate states with keyboard interaction (Space to toggle).',
            examples: [
                {
                    render: <CheckboxDemo />,
                    usage: `import { Checkbox } from '@dimensiondev/ui/Checkbox';

<div className="flex items-center space-x-2">
  <Checkbox id="terms" />
  <label htmlFor="terms">Accept terms and conditions</label>
</div>`,
                },
                {
                    render: <CheckboxIndeterminateDemo />,
                    usage: `import { Checkbox } from '@dimensiondev/ui/Checkbox';

// A parent checkbox that mirrors its children: checked={true | false | 'indeterminate'}
const checkedCount = Object.values(items).filter(Boolean).length;
const parentChecked = checkedCount === 2 ? true : checkedCount === 0 ? false : 'indeterminate';

<Checkbox
  id="select-all"
  checked={parentChecked}
  onCheckedChange={(checked) => setItems({ email: checked === true, push: checked === true })}
/>
<label htmlFor="select-all">Select all</label>
<Checkbox
  id="notify-email"
  checked={items.email}
  onCheckedChange={(checked) => setItems((prev) => ({ ...prev, email: checked === true }))}
/>
<label htmlFor="notify-email">Email notifications</label>`,
                },
            ],
        },
        {
            slug: 'field',
            title: 'Field',
            description:
                'Live @dimensiondev/ui/Field — a label, a control, a description and an error wired together. Field generates one id with useId and shares it through context: FieldLabel points htmlFor at it, and useField() hands { id, descriptionId, errorId, invalid } to the control so it can set id, aria-describedby and aria-invalid. FieldError renders role="alert" and nothing when it has no children. No react-hook-form dependency — pass invalid yourself, or use FormField (see Form Input) to derive it from react-hook-form.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="default">
                                <FieldDefaultDemo />
                            </Swatch>
                            <Swatch label="with description">
                                <FieldDescriptionDemo />
                            </Swatch>
                            <Swatch label="with error (type 3+ characters to clear)">
                                <FieldErrorDemo />
                            </Swatch>
                        </>
                    ),
                    usage: `import { Field, FieldDescription, FieldError, FieldLabel, useField } from '@dimensiondev/ui/Field';
import { Input, inputFieldClassName } from '@dimensiondev/ui/Input';

// The control reads the ids from the surrounding Field.
function UsernameInput({ hasError }: { hasError: boolean }) {
  const { id, descriptionId, errorId, invalid } = useField();
  return (
    <Input
      id={id}
      aria-describedby={[descriptionId, hasError ? errorId : undefined].filter(Boolean).join(' ')}
      aria-invalid={invalid || undefined}
      className={inputFieldClassName}
    />
  );
}

<Field invalid={!!error}>
  <FieldLabel>Username</FieldLabel>
  <UsernameInput hasError={!!error} />
  <FieldDescription>Shown on your profile.</FieldDescription>
  <FieldError>{error}</FieldError>
</Field>`,
                },
                {
                    render: (
                        <>
                            <Swatch label="Select">
                                <FieldSelectDemo />
                            </Swatch>
                            <Swatch label="Checkbox">
                                <FieldCheckboxDemo />
                            </Swatch>
                        </>
                    ),
                    usage: `import { Checkbox } from '@dimensiondev/ui/Checkbox';
import { Field, FieldDescription, FieldError, FieldLabel, useField } from '@dimensiondev/ui/Field';
import { SelectTrigger } from '@dimensiondev/ui/Select';

// Radix controls take the same three attributes: id, aria-describedby, aria-invalid.
function LanguageTrigger() {
  const { id, descriptionId, errorId, invalid } = useField();
  return (
    <SelectTrigger
      id={id}
      aria-describedby={[descriptionId, errorId].join(' ')}
      aria-invalid={invalid || undefined}
    >
      <SelectValue placeholder="Select a language" />
    </SelectTrigger>
  );
}

<Field invalid>
  <FieldLabel>Language</FieldLabel>
  <SelectRoot><LanguageTrigger /><SelectContent>{/* items */}</SelectContent></SelectRoot>
  <FieldDescription>Used for the interface and notifications.</FieldDescription>
  <FieldError>Choose a language to continue.</FieldError>
</Field>`,
                },
            ],
        },
        {
            slug: 'input',
            title: 'Input',
            description:
                'Live @dimensiondev/ui/Input — a plain <input> that adds no class of its own and only defaults autoComplete to "off". The shadcn field skin ships beside it as the inputFieldClassName string, whose colour tokens (border-input, ring-ring, text-muted-foreground) come from the consuming app\'s Tailwind config; callers apply it — and merge their overrides into it — with a merge-capable helper like `cn` from `@dimensiondev/utils/cn`.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="inputFieldClassName">
                                <InputDemo className={inputFieldClassName} placeholder="Contract address" />
                            </Swatch>
                            <Swatch label="inputFieldClassName disabled">
                                <InputDemo className={inputFieldClassName} placeholder="Contract address" disabled />
                            </Swatch>
                            <Swatch label="bare">
                                <InputDemo
                                    placeholder="0"
                                    className="w-full bg-transparent text-[32px] font-semibold leading-8 text-main outline-none placeholder:text-third"
                                />
                            </Swatch>
                        </>
                    ),
                    usage: `import { Input, inputFieldClassName } from '@dimensiondev/ui/Input';

<Input className={inputFieldClassName} placeholder="Contract address" value={value} onChange={onChange} />

// Overriding part of the field skin: merge it at the call site.
<Input className={cn(inputFieldClassName, 'h-10 rounded-lg border-0 text-sm')} />`,
                },
            ],
        },
        {
            slug: 'form-input',
            title: 'Form Input',
            description:
                'Live @dimensiondev/ui/FormInput + FormInputContainer — react-hook-form bound; FormInputContainer shows a maxLength counter once exceeded. Inside a Field (use FormField for the react-hook-form adapter) FormInput takes the Field id, adds the description and error ids to aria-describedby, and sets aria-invalid, so FieldLabel needs no htmlFor.',
            examples: [
                {
                    render: <FormInputDemo />,
                    usage: `import { FormInput } from '@dimensiondev/ui/FormInput';
import { FormInputContainer } from '@dimensiondev/ui/FormInputContainer';
import { FormProvider, useForm } from 'react-hook-form';

const methods = useForm({ defaultValues: { displayName: '' } });

<FormProvider {...methods}>
  <FormInputContainer name="displayName" maxLength={20}>
    <FormInput name="displayName" options={{ maxLength: 20 }} />
  </FormInputContainer>
</FormProvider>`,
                },
                {
                    render: (
                        <Swatch label="FormField + FormInput (error shows until 3+ characters)">
                            <FormFieldInputDemo />
                        </Swatch>
                    ),
                    usage: `import { FormField } from '@dimensiondev/ui/FormField';
import { FormInput } from '@dimensiondev/ui/FormInput';
import { FormProvider, useForm } from 'react-hook-form';

const methods = useForm({ mode: 'onChange', defaultValues: { username: '' } });

// FormField reads the form state of \`name\`: it sets invalid and renders the error message.
// FormInput picks up id, aria-describedby and aria-invalid from the Field, FieldLabel points htmlFor at it.
<FormProvider {...methods}>
  <FormField name="username" label="Username" description="Shown on your profile.">
    <FormInput
      name="username"
      options={{ minLength: { value: 3, message: 'Username must be at least 3 characters.' } }}
    />
  </FormField>
</FormProvider>`,
                },
            ],
        },
        {
            slug: 'form-textarea',
            title: 'Form Textarea',
            description:
                'Live @dimensiondev/ui/FormTextarea — react-hook-form bound, placeholder hides once a value is entered. Wired into a Field exactly like FormInput (see Form Input).',
            examples: [
                {
                    render: <FormTextareaDemo />,
                    usage: `import { FormTextarea } from '@dimensiondev/ui/FormTextarea';
import { FormProvider, useForm } from 'react-hook-form';

const methods = useForm({ defaultValues: { bio: '' } });

<FormProvider {...methods}>
  <FormTextarea name="bio" placeholder="Bio" rows={3} />
</FormProvider>`,
                },
                {
                    render: (
                        <Swatch label="FormField + FormTextarea">
                            <FormFieldTextareaDemo />
                        </Swatch>
                    ),
                    usage: `import { FormField } from '@dimensiondev/ui/FormField';
import { FormTextarea } from '@dimensiondev/ui/FormTextarea';
import { FormProvider, useForm } from 'react-hook-form';

const methods = useForm({ mode: 'onChange', defaultValues: { bio: '' } });

<FormProvider {...methods}>
  <FormField name="bio" label="Bio" description="Up to 80 characters.">
    <FormTextarea
      name="bio"
      rows={3}
      options={{ maxLength: { value: 80, message: 'Bio should not exceed 80 characters.' } }}
    />
  </FormField>
</FormProvider>`,
                },
            ],
        },
        {
            slug: 'error-message',
            title: 'Error Message',
            description:
                'Live @dimensiondev/ui/FormErrorText — text-xs font-medium leading-4 text-fail, shown beneath a field.',
            examples: [
                {
                    render: <FormErrorText>User Name is not available</FormErrorText>,
                    usage: `import { FormErrorText } from '@dimensiondev/ui/FormErrorText';
import { inputFieldClassName } from '@dimensiondev/ui/Input';

<FormErrorText>User Name is not available</FormErrorText>`,
                },
            ],
        },
        {
            slug: 'form-error-message',
            title: 'Form Error Message',
            description:
                "Live @dimensiondev/ui/ErrorMessage — reads a react-hook-form field's error via useFormState (matched by `name` against a `ValidationErrorCode`, split on ':' for the min/max-size codes' numeric suffix) and renders the localized message through FormErrorText.",
            examples: [
                {
                    render: <ErrorMessageDemo />,
                    usage: `import { ErrorMessage, ValidationErrorCode } from '@dimensiondev/ui/ErrorMessage';

useEffect(() => {
  setError('handle', { message: ValidationErrorCode.HANDLE_NOT_AVAILABLE_ERROR });
}, [setError]);

<ErrorMessage name="handle" control={control} />`,
                },
            ],
        },
        {
            slug: 'time-picker',
            title: 'Time Picker',
            description:
                'Live @dimensiondev/ui/TimePicker — click to open a scrollable hour/minute wheel; selected cell is rounded bg-lightHighlight text-white.',
            examples: [
                {
                    render: <TimePickerDemo />,
                    usage: `import { TimePicker } from '@dimensiondev/ui/TimePicker';

const [open, setOpen] = useState(false);
const [value, setValue] = useState(new Date());

<TimePicker open={open} onToggle={setOpen} value={value} onChange={setValue} />`,
                },
            ],
        },
        {
            slug: 'type-filter',
            title: 'Type Filter',
            description:
                'Live @dimensiondev/ui/TypeFilter — a checkbox-style multi/single-select list with a section title. title defaults to "Type filter" (overridable), the "Sign in" control label is built in via <Trans>; onTrackSelection fires with the newly-selected value, or \'all\' when a multi-select clears back to none. apps/web wraps this with analytics wiring (captureTypeFilterClickEvent) in components/TypeFilter/index.tsx.',
            examples: [
                {
                    render: <TypeFilterDemo />,
                    usage: `import { TypeFilter } from '@dimensiondev/ui/TypeFilter';

const [selected, setSelected] = useState<string[]>(['posts']);

<TypeFilter
  multiple
  options={[{ value: 'posts', label: 'Posts' }, { value: 'replies', label: 'Replies' }]}
  selectedOptions={selected}
  onOptionsChange={setSelected}
/>`,
                },
            ],
        },
        {
            slug: 'circle-checkbox',
            title: 'Circle Checkbox',
            description: 'Live @dimensiondev/ui/CircleCheckboxIcon — a checked/unchecked circular selection control.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="checked">
                                <CircleCheckboxIcon size={20} checked />
                            </Swatch>
                            <Swatch label="unchecked">
                                <CircleCheckboxIcon size={20} checked={false} />
                            </Swatch>
                        </>
                    ),
                    usage: `import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';

<CircleCheckboxIcon size={20} checked />
<CircleCheckboxIcon size={20} checked={false} />`,
                },
            ],
        },
        {
            slug: 'theme-option-card',
            title: 'Theme Option Card',
            description:
                'Live @dimensiondev/ui/ThemeOptionCard — a radio card with a fixed-palette screen preview for light, dark and follow-system themes. Click to select.',
            examples: [
                {
                    render: <ThemeOptionCardDemo />,
                    usage: `import { ThemeOptionCard } from '@dimensiondev/ui/ThemeOptionCard';

<div role="radiogroup" className="grid grid-cols-3 gap-3 sm:gap-4">
  <ThemeOptionCard variant="system" label="Follow System" selected={mode === 'system'} onClick={() => setMode('system')} />
  <ThemeOptionCard variant="light" label="Light Mode" selected={mode === 'light'} onClick={() => setMode('light')} />
  <ThemeOptionCard variant="dark" label="Dark Mode" selected={mode === 'dark'} onClick={() => setMode('dark')} />
</div>`,
                },
            ],
        },
        {
            slug: 'number-selector',
            title: 'Number Selector',
            description:
                'Live @dimensiondev/ui/NumberSelector — a Popover-based numeric picker used for the poll duration fields. Click to open the panel.',
            examples: [
                {
                    render: <NumberSelectorDemo />,
                    usage: `import { NumberSelector } from '@dimensiondev/ui/NumberSelector';

<NumberSelector label="Days" value={value} numbers={{ min: 0, max: 7 }} onChange={setValue} />
<NumberSelector label="Days" value={value} numbers={[0, 1, 2, 3, 7, 14]} onChange={setValue} />`,
                },
            ],
        },
        {
            slug: 'emoji-picker',
            title: 'Emoji Picker',
            description:
                'Live @dimensiondev/ui/EmojiPicker — click the trigger to open emoji-picker-react. Desktop uses a Tippy popover; below the medium breakpoint it opens as a bottom sheet. Selecting an emoji closes the desktop popover and leaves the sheet open.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="light">
                                <EmojiPickerDemo theme="light" />
                            </Swatch>
                            <Swatch label="dark">
                                <EmojiPickerDemo theme="dark" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { EmojiPicker } from '@dimensiondev/ui/EmojiPicker';

<EmojiPicker theme="light" onSelect={setEmoji}>
  <button type="button">😊</button>
</EmojiPicker>`,
                },
            ],
        },
        {
            slug: 'gif-picker',
            title: 'GIF Picker',
            description:
                'Live @dimensiondev/ui/GifPicker — a provider-neutral, props-driven GIF picker. Renders as a Modal at md+ and a bottom-sheet Popover below it. Data arrives through an InfiniteQueryResultLike-shaped `result` prop (so the package never touches @tanstack/react-query); `raw` on each item round-trips untouched back through `onSelect`. The tab bar only shows from two tabs up, a tab with `searchable: false` hides the search box, and `recentGifs` render above the grid until the viewer types. This demo is wired to mock data — search filters by title, the category pills swap the visible set.',
            examples: [
                {
                    render: <GifPickerDemo />,
                    usage: `import { GifPicker } from '@dimensiondev/ui/GifPicker';
import type { GifItem, GifPickerResult } from '@dimensiondev/ui/gifPickerTypes';

const [open, setOpen] = useState(false);
const [query, setQuery] = useState('');
// result is an InfiniteQueryResultLike<GifItem<T>> — e.g. a useInfiniteQuery
// whose \`select\` flattens the pages.

<GifPicker<GiphyGif>
  open={open}
  onClose={() => setOpen(false)}
  tabs={[
    { id: 'gifs', label: 'GIFs', searchable: true },
    { id: 'stickers', label: 'Stickers', searchable: true },
  ]}
  activeTabId={tab}
  onTabChange={setTab}
  categories={[{ id: 'trending', label: 'Trending' }]}
  activeCategoryId={category}
  onCategoryChange={setCategory}
  query={query}
  onQueryChange={setQuery}
  result={result}
  recentGifs={recentGifs}
  footer={<GiphyAttribution />}
  onSelect={(item) => insertGif(item.raw)}
/>`,
                },
            ],
        },
        {
            slug: 'date-picker',
            title: 'Date Picker',
            description:
                'Live @dimensiondev/ui/DatePicker — a month-grid calendar popover, used for scheduling posts and Luma-event date filtering. Day-of-week abbreviations are translated via t (lingui). Click the button to open, disabled dates are outside allowedDates. The Calendar card (Product › Calendar) composes this primitive.',
            examples: [
                {
                    render: <DatePickerDemo />,
                    usage: `import { DatePicker } from '@dimensiondev/ui/DatePicker';

<DatePicker
  open={open}
  onToggle={setOpen}
  date={date}
  allowedDates={allowedDates}
  onChange={setDate}
  onMonthChange={(date) => refetchAvailableDates(date)}
/>`,
                },
            ],
        },
    ],
};
