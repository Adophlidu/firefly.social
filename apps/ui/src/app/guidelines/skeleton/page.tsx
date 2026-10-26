import { Skeleton } from '@dimensiondev/ui/Skeleton';

import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const RULES: readonly GuidelineRule[] = [
    {
        title: 'Build placeholders from Skeleton',
        detail: (
            <>
                Every placeholder block is <code>@dimensiondev/ui/Skeleton</code>. No local <code>SkeletonLine</code> or{' '}
                <code>Block</code> helpers and no <code>&lt;div className=&quot;animate-pulse bg-…&quot; /&gt;</code>.
                Whether to show a skeleton at all is decided in /ui/guidelines/loading.
            </>
        ),
    },
    {
        title: 'Each block pulses, the wrapper does not',
        detail: (
            <>
                Lay the blocks out in plain containers. <code>animate-pulse</code> on a wrapper also fades its borders,
                dividers and any real content inside it, and it keeps pulsing under reduced motion.
            </>
        ),
    },
    {
        title: 'Never override the fill',
        detail: (
            <>
                Do not pass a <code>bg-*</code> class. The <code>skeleton</code> token (#ececef in light, 14% white in
                dark) is visible on <code>primaryBottom</code>, <code>bg</code> and <code>lightBg</code> surfaces in
                both themes; <code>bg-bg</code> disappears on white and <code>bg-third</code> is too heavy.
            </>
        ),
    },
    {
        title: 'Mirror the real layout',
        detail: (
            <>
                Copy the heights, widths, radii and gaps of what will replace it, so nothing jumps. Avatars are{' '}
                <code>rounded-full</code>; pills and buttons keep their radius; a text line is about the font size tall
                (<code>h-3</code> for 12–13px, <code>h-4</code> for 15px) with varied widths such as <code>w-3/4</code>{' '}
                and <code>w-1/2</code>. Render enough rows to fill the visible area, and no more.
            </>
        ),
    },
    {
        title: 'Real content waiting for a value',
        detail: (
            <>
                Prefer <code>&lt;Skeleton isLoading=&#123;isLoading&#125;&gt;</code> around the value. When the element
                has to stay mounted, toggle all three classes together:{' '}
                <code>bg-skeleton animate-pulse motion-reduce:animate-none</code>, never a subset.
            </>
        ),
    },
    {
        title: 'Announce the region, not the blocks',
        detail: (
            <>
                <code>Skeleton</code> renders <code>aria-hidden</code>. If the wait matters to a screen reader, put{' '}
                <code>role=&quot;status&quot;</code> and an <code>aria-label</code> on the container that holds the
                blocks.
            </>
        ),
    },
    {
        title: 'What is not a skeleton',
        detail: (
            <>
                The backdrop an image shows while it loads, a pulsing brand logo on a splash screen, and the spinner
                inside a button. Those follow their own components and /ui/guidelines/loading.
            </>
        ),
    },
];

function RowSkeleton() {
    return (
        <div className="flex w-full items-center gap-3">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
            </div>
        </div>
    );
}

export default function SkeletonGuidelinePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Skeleton"
                description="How to build a loading placeholder that matches the content it stands in for. Live component: /ui/feedback/skeleton."
            />
            <RuleList rules={RULES} />
            <Section title="Anatomy" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="A post: avatar, name and handle, two text lines, then the media.">
                    <div className="flex w-full flex-col gap-3">
                        <RowSkeleton />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-24 w-full rounded-lg" />
                    </div>
                </Specimen>
                <Specimen verdict="do" caption="A list: rows of the real height, enough to fill the area.">
                    <div className="flex w-full flex-col gap-4">
                        <RowSkeleton />
                        <RowSkeleton />
                        <RowSkeleton />
                    </div>
                </Specimen>
            </Section>
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="Plain card, pulsing blocks: the border stays steady.">
                    <div className="w-full rounded-xl border border-line p-3">
                        <RowSkeleton />
                    </div>
                </Specimen>
                <Specimen verdict="dont" caption="animate-pulse on the card: the border fades with it.">
                    <div className="w-full animate-pulse rounded-xl border border-line p-3">
                        <div className="flex w-full items-center gap-3">
                            <div className="size-10 shrink-0 rounded-full bg-skeleton" />
                            <div className="flex flex-1 flex-col gap-2">
                                <div className="h-4 w-3/4 rounded bg-skeleton" />
                                <div className="h-3 w-1/2 rounded bg-skeleton" />
                            </div>
                        </div>
                    </div>
                </Specimen>
                <Specimen verdict="do" caption="Blocks shaped like the row: avatar circle, lines of varied width.">
                    <RowSkeleton />
                </Specimen>
                <Specimen verdict="dont" caption="One slab for the whole row: the layout jumps when content lands.">
                    <Skeleton className="h-10 w-full" />
                </Specimen>
                <Specimen verdict="do" caption="The skeleton fill, visible on white and on bg.">
                    <div className="flex w-full gap-3">
                        <div className="flex-1 rounded-lg bg-primaryBottom p-3">
                            <Skeleton className="h-4 w-full" />
                        </div>
                        <div className="flex-1 rounded-lg bg-bg p-3">
                            <Skeleton className="h-4 w-full" />
                        </div>
                    </div>
                </Specimen>
                <Specimen verdict="dont" caption="bg-bg as the fill: on white it is nearly invisible.">
                    <div className="flex w-full gap-3">
                        <div className="flex-1 rounded-lg bg-primaryBottom p-3">
                            <div className="h-4 w-full animate-pulse rounded bg-bg motion-reduce:animate-none" />
                        </div>
                        <div className="flex-1 rounded-lg bg-bg p-3">
                            <div className="h-4 w-full animate-pulse rounded bg-bg motion-reduce:animate-none" />
                        </div>
                    </div>
                </Specimen>
            </Section>
        </main>
    );
}
