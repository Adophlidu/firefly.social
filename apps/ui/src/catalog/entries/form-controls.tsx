import type { CatalogCategory } from '#/catalog/types.js';
import { TimePickerDemo } from '#/components/catalog/TimePickerDemo.js';

export const formControlsCategory: CatalogCategory = {
    slug: 'form-controls',
    label: 'Form Controls',
    description: 'Inputs, switches, time and date pickers.',
    entries: [
        {
            slug: 'switch',
            title: 'Switch',
            description:
                'Static style reference only. bg-second (off) / data-[checked]:bg-highlight (on), in two sizes.',
            render: (
                <>
                    <span className="inline-flex h-[22px] w-11 items-center rounded-full bg-second p-1">
                        <span className="size-4 rounded-full bg-white" />
                    </span>
                    <span className="inline-flex h-[22px] w-11 items-center justify-end rounded-full bg-highlight p-1">
                        <span className="size-4 rounded-full bg-white" />
                    </span>
                    <span className="inline-flex h-[18px] w-8 items-center justify-end rounded-full bg-highlight p-0.5">
                        <span className="size-3.5 rounded-full bg-white" />
                    </span>
                </>
            ),
            usage: `<span className="inline-flex h-[22px] w-11 items-center rounded-full bg-second p-1">
  <span className="size-4 rounded-full bg-white" />
</span>`,
        },
        {
            slug: 'form-input',
            title: 'Form Input',
            description:
                'Static style reference only. h-12 rounded-2xl bg-bg — error state uses focus:shadow-inputDanger.',
            render: (
                <>
                    <input
                        readOnly
                        placeholder="Display name"
                        className="h-12 w-56 rounded-2xl border-none bg-bg px-4 text-main outline-none placeholder:text-second"
                    />
                    <input
                        readOnly
                        defaultValue="taken-handle"
                        className="h-12 w-56 rounded-2xl border-none bg-bg px-4 text-main outline-none ring-2 ring-fail/50"
                    />
                </>
            ),
            usage: `<input
  placeholder="Display name"
  className="h-12 w-56 rounded-2xl border-none bg-bg px-4 text-main outline-none placeholder:text-second"
/>`,
        },
        {
            slug: 'error-message',
            title: 'Error Message',
            description: 'Static style reference only. text-xs font-medium leading-4 text-fail, shown beneath a field.',
            render: <p className="text-xs font-medium leading-4 text-fail">User Name is not available</p>,
            usage: `<p className="text-xs font-medium leading-4 text-fail">User Name is not available</p>`,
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
    ],
};
