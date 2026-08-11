import { FormErrorText } from '@dimensiondev/ui/FormErrorText';

import type { CatalogCategory } from '#/catalog/types.js';
import { DatePickerDemo } from '#/components/catalog/DatePickerDemo.js';
import { ErrorMessageDemo } from '#/components/catalog/ErrorMessageDemo.js';
import { FormInputDemo } from '#/components/catalog/FormInputDemo.js';
import { FormTextareaDemo } from '#/components/catalog/FormTextareaDemo.js';
import { NumberSelectorDemo } from '#/components/catalog/NumberSelectorDemo.js';
import { Swatch } from '#/components/catalog/Swatch.js';
import { SwitchDemo } from '#/components/catalog/SwitchDemo.js';
import { TimePickerDemo } from '#/components/catalog/TimePickerDemo.js';
import { TypeFilterDemo } from '#/components/catalog/TypeFilterDemo.js';

export const formControlsCategory: CatalogCategory = {
    slug: 'form-controls',
    label: 'Form Controls',
    description: 'Inputs, switches, time and date pickers.',
    entries: [
        {
            slug: 'switch',
            title: 'Switch',
            description:
                'Live @dimensiondev/ui/Switch — bg-second (off) / data-[checked]:bg-highlight (on), in two sizes. Click to toggle.',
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
        {
            slug: 'form-input',
            title: 'Form Input',
            description:
                'Live @dimensiondev/ui/FormInput + FormInputContainer — react-hook-form bound; FormInputContainer shows a maxLength counter once exceeded.',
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
            slug: 'form-textarea',
            title: 'Form Textarea',
            description:
                'Live @dimensiondev/ui/FormTextarea — react-hook-form bound, placeholder hides once a value is entered.',
            render: <FormTextareaDemo />,
            usage: `import { FormTextarea } from '@dimensiondev/ui/FormTextarea';
import { FormProvider, useForm } from 'react-hook-form';

const methods = useForm({ defaultValues: { bio: '' } });

<FormProvider {...methods}>
  <FormTextarea name="bio" placeholder="Bio" rows={3} />
</FormProvider>`,
        },
        {
            slug: 'error-message',
            title: 'Error Message',
            description:
                'Live @dimensiondev/ui/FormErrorText — text-xs font-medium leading-4 text-fail, shown beneath a field. apps/web wraps this with validation-code + i18n mapping in components/Form/ErrorMessage.tsx.',
            render: <FormErrorText>User Name is not available</FormErrorText>,
            usage: `import { FormErrorText } from '@dimensiondev/ui/FormErrorText';

<FormErrorText>User Name is not available</FormErrorText>`,
        },
        {
            slug: 'form-error-message',
            title: 'Form Error Message',
            description:
                "Live @dimensiondev/ui/ErrorMessage — reads a react-hook-form field's error via useFormState and renders it through FormErrorText. renderValidationMessage is a required render-prop; apps/web's wrapper (components/Form/ErrorMessage.tsx) supplies the full validation-code → lingui-translated-text switch, so all its call sites needed zero changes (same generic-shell pattern as SourceTabs/PredictionMarketResolution).",
            render: <ErrorMessageDemo />,
            usage: `import { ErrorMessage, ValidationErrorCode } from '@dimensiondev/ui/ErrorMessage';
import { Trans } from '@lingui/react/macro';

<ErrorMessage
  name="handle"
  control={control}
  renderValidationMessage={(code, extra) => {
    switch (code) {
      case ValidationErrorCode.HANDLE_NOT_AVAILABLE_ERROR:
        return <Trans>User Name is not available</Trans>;
      // ...other codes
    }
  }}
/>`,
        },
        {
            slug: 'time-picker',
            title: 'Time Picker',
            description:
                'Live @dimensiondev/ui/TimePicker — click to open a scrollable hour/minute wheel; selected cell is rounded bg-lightHighlight text-white.',
            render: <TimePickerDemo />,
            usage: `import { TimePicker } from '@dimensiondev/ui/TimePicker';

const [open, setOpen] = useState(false);
const [value, setValue] = useState(new Date());

<TimePicker open={open} onToggle={setOpen} value={value} onChange={setValue} />`,
        },
        {
            slug: 'date-picker',
            title: 'Date Picker',
            description:
                'Static style reference only. rounded-2xl border border-line bg-bgModal panel; selected day is bg-fireflyBrand text-white, allowed days get a border-second ring.',
            render: (
                <div className="w-72 rounded-2xl border border-line bg-bgModal px-1.5 pt-1.5">
                    <div className="flex items-center justify-between">
                        <p className="pl-2 font-bold text-main">March 2026</p>
                    </div>
                    <table className="w-full">
                        <thead>
                            <tr className="text-sm font-bold text-third">
                                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                                    <th key={d} className="pb-1 font-bold">
                                        {d}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                                    <td key={d} className="p-[5px] text-center">
                                        <span
                                            className={
                                                d === 4
                                                    ? 'flex size-[28px] items-center justify-center rounded-full !border-none bg-fireflyBrand text-sm leading-5 text-white'
                                                    : d === 6
                                                      ? 'flex size-[28px] items-center justify-center rounded-full border border-second text-sm leading-5 text-second'
                                                      : 'flex size-[28px] items-center justify-center rounded-full text-sm leading-5 text-second'
                                            }
                                        >
                                            {d}
                                        </span>
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
            ),
            usage: `<span className="flex size-[28px] items-center justify-center rounded-full !border-none bg-fireflyBrand text-sm leading-5 text-white">
  4
</span>
<span className="flex size-[28px] items-center justify-center rounded-full border border-second text-sm leading-5 text-second">
  6
</span>`,
        },
        {
            slug: 'type-filter',
            title: 'Type Filter',
            description:
                "Live @dimensiondev/ui/TypeFilter — a checkbox-style multi/single-select list with a section title. title/signInLabel are required plain-ReactNode props (no lingui default baked in); onTrackSelection fires with the newly-selected value, or 'all' when a multi-select clears back to none. apps/web wraps this with the lingui-translated defaults and analytics wiring (captureTypeFilterClickEvent) in components/TypeFilter/index.tsx — the 4 existing call sites needed zero changes.",
            render: <TypeFilterDemo />,
            usage: `import { TypeFilter } from '@dimensiondev/ui/TypeFilter';

const [selected, setSelected] = useState<string[]>(['posts']);

<TypeFilter
  multiple
  title="Type filter"
  signInLabel="Sign in"
  options={[{ value: 'posts', label: 'Posts' }, { value: 'replies', label: 'Replies' }]}
  selectedOptions={selected}
  onOptionsChange={setSelected}
/>`,
        },
        {
            slug: 'number-selector',
            title: 'Number Selector',
            description:
                'Live @dimensiondev/ui/NumberSelector — a Popover-based numeric picker used for the poll duration fields. Click to open the panel.',
            render: <NumberSelectorDemo />,
            usage: `import { NumberSelector } from '@dimensiondev/ui/NumberSelector';

<NumberSelector label="Days" value={value} numbers={{ min: 0, max: 7 }} onChange={setValue} />
<NumberSelector label="Days" value={value} numbers={[0, 1, 2, 3, 7, 14]} onChange={setValue} />`,
        },
        {
            slug: 'date-picker',
            title: 'Date Picker',
            description:
                'Live @dimensiondev/ui/DatePicker — a month-grid calendar popover, used for scheduling posts and Luma-event date filtering. Day-of-week abbreviations are translated via t (lingui). Click the button to open, disabled dates are outside allowedDates.',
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
};
