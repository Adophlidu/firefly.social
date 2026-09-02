import '@dimensiondev/ui/Tooltip.css';

import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { FormErrorText } from '@dimensiondev/ui/FormErrorText';

import type { CatalogCategory } from '#/catalog/types.js';
import { DatePickerDemo } from '#/components/catalog/form-controls/DatePickerDemo.js';
import { EmojiPickerDemo } from '#/components/catalog/form-controls/EmojiPickerDemo.js';
import { ErrorMessageDemo } from '#/components/catalog/form-controls/ErrorMessageDemo.js';
import { FormInputDemo } from '#/components/catalog/form-controls/FormInputDemo.js';
import { FormTextareaDemo } from '#/components/catalog/form-controls/FormTextareaDemo.js';
import { NumberSelectorDemo } from '#/components/catalog/form-controls/NumberSelectorDemo.js';
import { SportLineSelectorDemo } from '#/components/catalog/form-controls/SportLineSelectorDemo.js';
import { SwitchDemo } from '#/components/catalog/form-controls/SwitchDemo.js';
import { TimePickerDemo } from '#/components/catalog/form-controls/TimePickerDemo.js';
import { TypeFilterDemo } from '#/components/catalog/form-controls/TypeFilterDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const formControlsCategory: CatalogCategory = {
    slug: 'form-controls',
    label: 'Form Controls',
    description: 'Inputs, switches, time, date, and emoji pickers.',
    entries: [
        {
            slug: 'switch',
            title: 'Switch',
            description:
                'Live @dimensiondev/ui/Switch — bg-second (off) / data-[checked]:bg-highlight (on), in two sizes. Click to toggle.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="medium">
                                <SwitchDemo size="medium" />
                            </Swatch>
                            <Swatch label="small">
                                <SwitchDemo size="small" />
                            </Swatch>
                            <Swatch label="loading">
                                <SwitchDemo size="medium" loading />
                            </Swatch>
                        </>
                    ),
                    usage: `import { Switch } from '@dimensiondev/ui/Switch';

<Switch size="medium" checked={checked} onChange={setChecked} />
<Switch size="small" checked={checked} onChange={setChecked} />
<Switch size="medium" checked={checked} onChange={setChecked} loading />`,
                },
            ],
        },
        {
            slug: 'form-input',
            title: 'Form Input',
            description:
                'Live @dimensiondev/ui/FormInput + FormInputContainer — react-hook-form bound; FormInputContainer shows a maxLength counter once exceeded.',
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
            ],
        },
        {
            slug: 'form-textarea',
            title: 'Form Textarea',
            description:
                'Live @dimensiondev/ui/FormTextarea — react-hook-form bound, placeholder hides once a value is entered.',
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
            slug: 'sport-line-selector',
            title: 'Sport Line Selector',
            description:
                'Live @dimensiondev/ui/SportLineSelector — a row of toggle chips for picking a spread/total line (e.g. "-2.5" / "+2.5"). Renders nothing for a single-line market. Click a chip to select it.',
            examples: [
                {
                    render: <SportLineSelectorDemo />,
                    usage: `import { SportLineSelector } from '@dimensiondev/ui/SportLineSelector';

<SportLineSelector lines={availableLines} selectedLine={selectedLine} onSelect={setSelectedLine} />`,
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
            slug: 'date-picker',
            title: 'Date Picker',
            description:
                'Live @dimensiondev/ui/DatePicker — a month-grid calendar popover, used for scheduling posts and Luma-event date filtering. Day-of-week abbreviations are translated via t (lingui). Click the button to open, disabled dates are outside allowedDates.',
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
