import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

interface Layer {
    name: string;
    value: string;
    resolved: number;
    usage: string;
}

// theme.extend.zIndex in apps/web/tailwind.config.cjs, ordered by resolved value.
const LAYERS: readonly Layer[] = [
    { name: 'z-1', value: "'1'", resolved: 1, usage: 'Local stacking — lift a child above a sibling.' },
    { name: 'z-navbar', value: 'var(--z-navbar, 37)', resolved: 37, usage: 'Sticky top navigation bar.' },
    {
        name: 'z-banner',
        value: 'var(--z-banner, 38)',
        resolved: 38,
        usage: 'Announcement / status banner under the navbar.',
    },
    { name: 'z-modal', value: "'40'", resolved: 40, usage: 'Dialog + backdrop. Literal — no CSS-var override.' },
    {
        name: 'z-menu',
        value: 'var(--z-menu, 41)',
        resolved: 41,
        usage: 'Dropdown / context menus — above modals on purpose.',
    },
];

export default function LayeringPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Layering"
                description="theme.extend.zIndex in apps/web/tailwind.config.cjs. Five named steps, not a dense scale. navbar / banner / menu each read from a CSS variable (--z-navbar, …) with the number as fallback, so a host page can retune them; z-modal is a hard 40. Note the ordering: menu (41) deliberately sits above modal (40) so a select opened inside a dialog isn't clipped."
            />

            <Section
                title="Stack"
                description="Higher in the list = higher z-index = closer to the viewer."
                contentClassName="flex flex-col-reverse gap-2"
            >
                {LAYERS.map((layer, index) => (
                    <div
                        key={layer.name}
                        className="rounded-xl border border-secondaryLine bg-primaryBottom px-4 py-3 shadow-sm"
                        style={{ marginLeft: `${index * 1.5}rem` }}
                    >
                        <div className="flex items-baseline justify-between gap-3">
                            <p className="font-mono text-sm text-main">{layer.name}</p>
                            <span className="font-mono text-[10px] text-third">{layer.resolved}</span>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] text-third">{layer.value}</p>
                        <p className="mt-1 text-xs text-second">{layer.usage}</p>
                    </div>
                ))}
            </Section>

            <Section title="Reference" description="" contentClassName="flex flex-col">
                <div className="grid grid-cols-[auto_auto_1fr] gap-x-6 gap-y-2 text-sm">
                    <p className="font-mono text-xs font-semibold text-third">utility</p>
                    <p className="font-mono text-xs font-semibold text-third">value</p>
                    <p className="text-xs font-semibold text-third">use</p>
                    {LAYERS.map((layer) => (
                        <FragmentRow key={layer.name} layer={layer} />
                    ))}
                </div>
            </Section>
        </main>
    );
}

function FragmentRow({ layer }: { layer: Layer }) {
    return (
        <>
            <p className="font-mono text-xs text-main">{layer.name}</p>
            <p className="font-mono text-xs text-second">{layer.value}</p>
            <p className="text-xs text-second">{layer.usage}</p>
        </>
    );
}
