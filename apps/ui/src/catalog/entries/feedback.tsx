import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { Loading } from '@dimensiondev/ui/Loading';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { CheckCircleIcon, ExclamationCircleIcon, XCircleIcon } from '@heroicons/react/24/solid';

import type { CatalogCategory } from '#/catalog/types.js';
import { Swatch } from '#/components/catalog/Swatch.js';

export const feedbackCategory: CatalogCategory = {
    slug: 'feedback',
    label: 'Feedback',
    description: 'Loading states, snackbars, and empty states.',
    entries: [
        {
            slug: 'loading',
            title: 'Loading',
            description: 'Live @dimensiondev/ui/LoadingIcon and @dimensiondev/ui/Loading.',
            render: (
                <>
                    <Swatch label="small">
                        <LoadingIcon size={16} />
                    </Swatch>
                    <Swatch label="default (24px)">
                        <LoadingIcon />
                    </Swatch>
                    <Swatch label="panel">
                        <Loading className="h-24 w-40 rounded-xl border border-line" minHeight="auto" />
                    </Swatch>
                </>
            ),
            usage: `import { Loading } from '@dimensiondev/ui/Loading';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';

<LoadingIcon size={16} />
<LoadingIcon />
<Loading className="h-24 w-40 rounded-xl border border-line" minHeight="auto" />`,
        },
        {
            slug: 'snackbar',
            title: 'Snackbar',
            description:
                'Static style reference only. Solid rounded-lg pill, shadow-lg, min-w-[300px] — variantClasses from Snackbar.tsx.',
            render: (
                <>
                    <Swatch label="success (bg-success)">
                        <div className="flex min-w-[280px] items-center gap-3 rounded-lg bg-success px-4 py-3 text-sm text-white shadow-lg">
                            <CheckCircleIcon className="size-6" />
                            Changes saved
                        </div>
                    </Swatch>
                    <Swatch label="error (bg-commonDanger)">
                        <div className="flex min-w-[280px] items-center gap-3 rounded-lg bg-commonDanger px-4 py-3 text-sm text-white shadow-lg">
                            <XCircleIcon className="size-6" />
                            Something went wrong
                        </div>
                    </Swatch>
                    <Swatch label="warning (bg-commonWarn)">
                        <div className="flex min-w-[280px] items-center gap-3 rounded-lg bg-commonWarn px-4 py-3 text-sm text-white shadow-lg">
                            <ExclamationCircleIcon className="size-6" />
                            Check your connection
                        </div>
                    </Swatch>
                </>
            ),
            usage: `<div className="flex min-w-[280px] items-center gap-3 rounded-lg bg-success px-4 py-3 text-sm text-white shadow-lg">
  <CheckCircleIcon className="size-6" />
  Changes saved
</div>`,
        },
        {
            slug: 'no-results-fallback',
            title: 'No Results Fallback',
            description: 'Live @dimensiondev/ui/NoResultsFallback component.',
            render: <NoResultsFallback message="There is no data available for display." />,
            usage: `import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';

<NoResultsFallback message="There is no data available for display." />`,
        },
        {
            slug: 'circle-checkbox',
            title: 'Circle Checkbox',
            description: 'Live @dimensiondev/ui/CircleCheckboxIcon component.',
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
};
