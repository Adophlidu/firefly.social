import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { Loading } from '@dimensiondev/ui/Loading';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { CheckCircleIcon, ExclamationCircleIcon, XCircleIcon } from '@heroicons/react/24/solid';

import { PageHeading } from '#/components/catalog/PageHeading.js';
import { Section } from '#/components/catalog/Section.js';
import { Swatch } from '#/components/catalog/Swatch.js';

export default function FeedbackPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Feedback"
                description="Loading, Circle Checkbox, and No Results Fallback render the real @dimensiondev/ui components. The rest is a static style reference only — no dismissal wired up. Classes are copied from Snackbar.tsx."
            />

            <Section title="Loading" description="Live @dimensiondev/ui/LoadingIcon and @dimensiondev/ui/Loading.">
                <Swatch label="small">
                    <LoadingIcon size={16} />
                </Swatch>
                <Swatch label="default (24px)">
                    <LoadingIcon />
                </Swatch>
                <Swatch label="panel">
                    <Loading className="h-24 w-40 rounded-xl border border-line" minHeight="auto" />
                </Swatch>
            </Section>

            <Section
                title="Snackbar"
                description="Solid rounded-lg pill, shadow-lg, min-w-[300px] — variantClasses from Snackbar.tsx."
            >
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
            </Section>

            <Section title="No Results Fallback" description="Live @dimensiondev/ui/NoResultsFallback component.">
                <NoResultsFallback message="There is no data available for display." />
            </Section>

            <Section title="Circle Checkbox" description="Live @dimensiondev/ui/CircleCheckboxIcon component.">
                <Swatch label="checked">
                    <CircleCheckboxIcon size={20} checked />
                </Swatch>
                <Swatch label="unchecked">
                    <CircleCheckboxIcon size={20} checked={false} />
                </Swatch>
            </Section>
        </main>
    );
}
