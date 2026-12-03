import BetHistoryEmptyIcon from '@dimensiondev/assets/bet-history-empty.svg';
import ChatHistoryEmptyIcon from '@dimensiondev/assets/chat-history-empty.svg';
import EmptyStatusIcon from '@dimensiondev/assets/empty-status.svg';
import GhostIcon from '@dimensiondev/assets/ghost.svg';
import ProtectedIcon from '@dimensiondev/assets/protected.svg';
import PageErrorIcon from '@dimensiondev/assets/radar.svg';
import SuspendedIcon from '@dimensiondev/assets/suspended.svg';
import SwapEmptyIcon from '@dimensiondev/assets/swap-empty.svg';
import WalletEmptyIcon from '@dimensiondev/assets/wallet-empty.svg';
import type { ComponentType, ReactNode, SVGAttributes } from 'react';

import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';
import { Link } from '#/esm/Link.js';

// Spot illustrations are drawn on a 160×128 canvas; every overlay below uses that coordinate space.
const SPOT_SIZES = [
    { name: 'lg', width: 160, height: 128, use: 'Full page or full panel: not found, error, an empty feed.' },
    { name: 'md', width: 120, height: 96, use: 'Inside a card, a modal, or a list column.' },
    { name: 'sm', width: 80, height: 64, use: 'Compact rows and small popovers.' },
] as const;

type SpotComponent = ComponentType<SVGAttributes<SVGElement>>;

const SPOTS: ReadonlyArray<{ Icon: SpotComponent; label: string }> = [
    { Icon: GhostIcon, label: 'Empty list · square' },
    { Icon: EmptyStatusIcon, label: 'Missing space · circle' },
    { Icon: WalletEmptyIcon, label: 'Wallet empty · landscape' },
    { Icon: SwapEmptyIcon, label: 'Swap history · square' },
    { Icon: BetHistoryEmptyIcon, label: 'Bet history · portrait' },
    { Icon: ChatHistoryEmptyIcon, label: 'Chat history · landscape' },
    { Icon: ProtectedIcon, label: 'Protected · portrait' },
    { Icon: SuspendedIcon, label: 'Suspended · circle' },
    { Icon: PageErrorIcon, label: 'Page error · landscape' },
];

const KINDS = [
    {
        kind: 'Spot',
        canvas: '160×128 (5:4)',
        sizes: 'lg 160×128 · md 120×96 · sm 80×64',
        use: 'Empty lists, missing content, page errors. The default kind.',
    },
    {
        kind: 'Glyph',
        canvas: '48×48',
        sizes: 'Fills the square canvas; fills the short side of a wide rectangle',
        use: 'Centred in an image box that failed to load.',
    },
    {
        kind: 'Avatar',
        canvas: 'The avatar box',
        sizes: 'Scales with the box',
        use: 'A missing profile picture.',
    },
    {
        kind: 'Scene',
        canvas: '200×200, or 302×208 wide',
        sizes: 'Fixed',
        use: 'Signed-out screens. The only kind in color.',
    },
    {
        kind: 'Watermark',
        canvas: '80×80',
        sizes: 'Fixed',
        use: 'A faint mark behind content, such as the anonymous composer.',
    },
] as const;

const TONES = [
    { name: 'Stroke', value: '100%', opacity: 1, body: 'Every outline.' },
    { name: 'Detail', value: '35%', opacity: 0.35, body: 'Text lines, a second fill, small secondary shapes.' },
    { name: 'Decoration', value: '50%', opacity: 0.5, body: 'Plus signs, rings, dots, dashed outlines, trend lines.' },
    { name: 'Surface', value: '12%', opacity: 0.12, body: 'The fill inside the main object.' },
] as const;

const CONSTRUCTION = [
    {
        title: 'Canvas, margin and keyline',
        body: 'A spot is drawn on a 160×128 canvas. Nothing but decoration enters the 16px margin. The main object sits in the 96×96 keyline box in the middle (x 32–128, y 16–112).',
    },
    {
        title: 'Keyline shapes',
        body: 'Pick the shape that matches the object, so objects of different shapes look the same size: square 88×88, circle Ø96, landscape 96×72, portrait 72×96. Composite drawings, such as a card above a tray, fill the whole 96×96 box.',
    },
    {
        title: 'One line weight',
        body: 'Strokes are 2px with round caps and round joins, at every rendered size. Inline SVGs set vector-effect="non-scaling-stroke" so lg, md and sm all keep 2px. Solid parts, such as a magnifier handle, a button or a dot, are fills, never a thicker stroke.',
    },
    {
        title: 'Corner radius',
        body: 'Objects 48px and larger: 8. Objects 16–47px: 6. Text lines and buttons: fully round. Coins and buttons can be circles.',
    },
    {
        title: 'Decorations',
        body: 'Two to four marks at the decoration tone, placed in the empty space the drawing leaves: 4px clear of the art, 8px inside the canvas edge. Pluses are 8 or 10px, rings Ø6 or Ø8, dots Ø3, Ø4 or Ø5. Mix sizes within a picture, and give each picture its own layout so no two drawings share one.',
    },
    {
        title: 'Dashed means missing',
        body: 'A 4/4 dashed outline at the decoration tone marks the thing that would be there: the post that is not in the list, the app tile that did not load.',
    },
] as const;

const RULES = [
    {
        title: 'Show the job',
        body: 'Draw the object that is missing or broken, the way a user would name it: an inbox, a wallet, a bet slip, a microphone, a browser window. No landscape or characters. Failed pictures are the exception: they use the monochrome Firefly mark, not a picture of a picture.',
    },
    {
        title: 'Gray, from currentColor',
        body: 'Inline SVGs use currentColor only, and callers set text-illustration opacity-illustration. The ink is opaque and the whole drawing fades once, so strokes and fills that meet keep one tone. text-third is translucent in dark mode and stacks where shapes overlap. No baked hex in an inline SVG.',
    },
    {
        title: 'Data-URI SVGs when the caller needs an img src',
        body: 'An img src cannot follow currentColor, so failed-picture and avatar fallbacks live as SVG data URIs in @dimensiondev/ui/fallbackImages. Light: ink #b1b1b1 on #f2f2f2. Dark: white at 44% (the dark --color-third) on #262626. A light/dark pair keeps the same drawing.',
    },
    {
        title: 'Color only at sign-in',
        body: 'Scenes use the source color at the same tones, plus the source logo from packages/assets/*-fill.svg in white on a solid 36px badge. X and Wallet use #8c8c8c because their own color is black or white.',
    },
    {
        title: 'Flat',
        body: 'No gradients, shadows, blur, 3D or textures. The Firefly mark used for failed pictures is the one allowed pixel drawing.',
    },
] as const;

const PROPORTIONS = [
    {
        title: 'Glyph',
        body: 'Drawn on a 48 grid with a 2px stroke at 48. The stroke scales with the glyph. Failed pictures fill that grid with the 15×15 Firefly mark (packages/assets/firefly-monochrome.svg): square maps the grid onto the whole canvas, rectangle onto the short side. App tiles are 18×18 with a 4px gap.',
    },
    {
        title: 'Avatar',
        body: 'A neutral person on a disc. The head is 33% of the box wide, centred at 41% from the top. The shoulders are 66% wide and start at 66%. Light: #c4c4c4 on #ececec. Dark: #555555 on #2e2e2e.',
    },
    {
        title: 'Scene',
        body: 'A 120×132 profile card, radius 16, 8% surface. The badge is centred 8px inside the card’s top-right corner. The wide variant adds 70×100 side cards, 8px from the card, at 40% stroke.',
    },
    {
        title: 'Watermark',
        body: 'Drawn on an 80 grid with a 12px margin and a 2px stroke, in the same ink and tones as a spot: outlines at 100%, a 12% surface. Uses currentColor in a single SVG.',
    },
] as const;

const USAGE = `import GhostIcon from '@dimensiondev/assets/ghost.svg';

<GhostIcon width={160} height={128} className="text-illustration opacity-illustration" />   // lg
<GhostIcon width={120} height={96} className="text-illustration opacity-illustration" />    // md
<GhostIcon width={80} height={64} className="text-illustration opacity-illustration" />     // sm

<NoResultsFallback illustration={BetHistoryEmptyIcon} message="..." />`;

const ADDING = [
    'Check the Placeholders page first. A new screen with the same job reuses the existing drawing.',
    'Pick the kind. Most new drawings are spots.',
    'Name the object for the job, then pick its keyline shape.',
    'Draw it on the 160×128 canvas: 2px round strokes, the four tones, the radius rules, decorations in the drawing’s own empty space.',
    'Export inline SVG with currentColor and non-scaling strokes. Put img-src fallbacks in @dimensiondev/ui/fallbackImages so every app shares one source.',
    'Put the SVG in packages/assets and add a card to the Placeholders page importing it directly.',
    'Check it at lg, md and sm next to the other spots, in both themes.',
];

const MARGIN_STROKE = 'var(--color-line2)';
const KEYLINE_STROKE = 'rgb(var(--color-firefly-brand-rgb))';

/** The spot canvas guides, drawn over an illustration in the same 160×128 space. */
function SpotGuides({ showShapes = false }: { showShapes?: boolean }) {
    return (
        <svg viewBox="0 0 160 128" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
            <rect
                x="16"
                y="16"
                width="128"
                height="96"
                fill="none"
                stroke={MARGIN_STROKE}
                strokeDasharray="2 2"
                vectorEffect="non-scaling-stroke"
            />
            <rect
                x="32"
                y="16"
                width="96"
                height="96"
                fill="none"
                stroke={KEYLINE_STROKE}
                strokeOpacity="0.6"
                vectorEffect="non-scaling-stroke"
            />
            {showShapes ? (
                <g fill="none" stroke={KEYLINE_STROKE} strokeOpacity="0.35" vectorEffect="non-scaling-stroke">
                    <rect x="36" y="20" width="88" height="88" vectorEffect="non-scaling-stroke" />
                    <circle cx="80" cy="64" r="48" vectorEffect="non-scaling-stroke" />
                    <rect x="32" y="28" width="96" height="72" vectorEffect="non-scaling-stroke" />
                    <rect x="44" y="16" width="72" height="96" vectorEffect="non-scaling-stroke" />
                </g>
            ) : null}
        </svg>
    );
}

function SpotFrame({
    width,
    height,
    label,
    guides = true,
    children,
}: {
    width: number;
    height: number;
    label: string;
    guides?: boolean;
    children?: ReactNode;
}) {
    return (
        <figure className="flex flex-col items-center gap-2">
            <div className="relative rounded-lg bg-primaryBottom" style={{ width, height }}>
                {children}
                {guides ? <SpotGuides /> : null}
            </div>
            <figcaption className="font-mono text-micro text-third">{label}</figcaption>
        </figure>
    );
}

function Spot({ Icon, width, height }: { Icon: SpotComponent; width: number; height: number }) {
    return (
        <Icon
            width={width}
            height={height}
            className="absolute inset-0 text-illustration opacity-illustration"
            aria-hidden
        />
    );
}

function RuleRows({ rules }: { rules: ReadonlyArray<{ title: string; body: string }> }) {
    return (
        <>
            {rules.map((rule) => (
                <div key={rule.title} className="border-b border-secondaryLine pb-4 last:border-b-0 last:pb-0">
                    <p className="text-sm font-semibold text-main">{rule.title}</p>
                    <p className="mt-1 text-xs leading-5 text-second">{rule.body}</p>
                </div>
            ))}
        </>
    );
}

export default function IllustrationPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Illustration"
                description="Guidelines for the drawings the product shows when something is empty, missing, broken or signed out. They are plain line drawings of the thing that is missing, in one gray, on a shared canvas and keyline, so any two of them look like a set."
            >
                <p className="mt-3 text-sm text-second">
                    Every drawing in use, with its source file and where it appears, is on the{' '}
                    <Link href="/guidelines/placeholders" className="text-fireflyBrand hover:underline">
                        Placeholders
                    </Link>{' '}
                    page.
                </p>
            </PageHeading>

            <Section
                title="Kinds"
                description="Five kinds cover the product. Each has its own canvas."
                contentClassName="block"
            >
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                        <thead className="text-xs text-third">
                            <tr>
                                <th className="pb-2 font-medium">Kind</th>
                                <th className="pb-2 font-medium">Canvas</th>
                                <th className="pb-2 font-medium">Sizes</th>
                                <th className="pb-2 font-medium">Used for</th>
                            </tr>
                        </thead>
                        <tbody>
                            {KINDS.map((row) => (
                                <tr key={row.kind} className="border-t border-secondaryLine align-top">
                                    <td className="py-2 pr-4 font-semibold text-main">{row.kind}</td>
                                    <td className="py-2 pr-4 font-mono text-xs text-main">{row.canvas}</td>
                                    <td className="py-2 pr-4 font-mono text-xs text-main">{row.sizes}</td>
                                    <td className="py-2 text-second">{row.use}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Section>

            <Section
                title="Spot sizes"
                description="One 160×128 source per spot. The box sets the size; the stroke stays 2px."
                contentClassName="flex flex-col gap-6"
            >
                <div className="flex flex-wrap items-end justify-center gap-8">
                    {SPOT_SIZES.map(({ name, width, height }) => (
                        <SpotFrame key={name} width={width} height={height} label={`${name} · ${width}×${height}`}>
                            <Spot Icon={GhostIcon} width={width} height={height} />
                        </SpotFrame>
                    ))}
                </div>
                <ul className="space-y-1 text-xs text-second">
                    {SPOT_SIZES.map(({ name, use }) => (
                        <li key={name}>
                            <span className="font-mono text-main">{name}</span> {use}
                        </li>
                    ))}
                </ul>
            </Section>

            <Section title="Construction" contentClassName="flex flex-col gap-8">
                <div className="flex flex-col gap-6 md:flex-row md:items-start">
                    <div className="flex flex-col gap-4 md:w-1/2">
                        <RuleRows rules={CONSTRUCTION} />
                    </div>
                    <div className="flex flex-col items-center gap-2 md:w-1/2">
                        <div className="relative h-64 w-80 rounded-lg bg-primaryBottom">
                            <SpotGuides showShapes />
                        </div>
                        <p className="max-w-80 text-center text-micro text-third">
                            Dashed: the 16px margin. Solid: the 96×96 keyline box, with the four keyline shapes inside
                            it.
                        </p>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
                    {SPOTS.map(({ Icon, label }) => (
                        <SpotFrame key={label} width={160} height={128} label={label}>
                            <Spot Icon={Icon} width={160} height={128} />
                        </SpotFrame>
                    ))}
                </div>
            </Section>

            <Section
                title="Tones"
                description="Four shares of one ink. In the product the ink is text-illustration, faded by opacity-illustration."
                contentClassName="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
                {TONES.map((tone) => (
                    <div key={tone.name} className="flex items-start gap-3">
                        <span
                            className="mt-0.5 size-10 shrink-0 rounded-lg border border-secondaryLine"
                            style={{
                                backgroundColor: 'var(--color-illustration)',
                                opacity: `calc(var(--illustration-opacity) * ${tone.opacity})`,
                            }}
                        />
                        <div>
                            <p className="text-sm font-semibold text-main">
                                {tone.name} <span className="font-mono text-xs text-third">{tone.value}</span>
                            </p>
                            <p className="mt-0.5 text-xs leading-5 text-second">{tone.body}</p>
                        </div>
                    </div>
                ))}
            </Section>

            <Section title="Rules" contentClassName="flex flex-col gap-4">
                <RuleRows rules={RULES} />
            </Section>

            <Section title="Glyphs, avatars, scenes and watermarks" contentClassName="flex flex-col gap-4">
                <RuleRows rules={PROPORTIONS} />
            </Section>

            <Section title="Using a spot" contentClassName="block">
                <pre className="overflow-x-auto font-mono text-xs leading-6 text-main">{USAGE}</pre>
            </Section>

            <Section title="Adding an illustration" contentClassName="block">
                <ol className="list-decimal space-y-2 pl-5 text-sm text-main">
                    {ADDING.map((step) => (
                        <li key={step}>{step}</li>
                    ))}
                </ol>
            </Section>
        </main>
    );
}
