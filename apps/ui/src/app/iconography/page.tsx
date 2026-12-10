import { AddCircleIcon } from '@dimensiondev/icons/AddCircleIcon';
import { ArrowRightIcon } from '@dimensiondev/icons/ArrowRightIcon';
import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClearIcon } from '@dimensiondev/icons/ClearIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { CommentIcon } from '@dimensiondev/icons/CommentIcon';
import type { IconComponent } from '@dimensiondev/icons/createIcon';
import { EventsIcon } from '@dimensiondev/icons/EventsIcon';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { HomeIcon } from '@dimensiondev/icons/HomeIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { NotificationIcon } from '@dimensiondev/icons/NotificationIcon';
import { PredictionsIcon } from '@dimensiondev/icons/PredictionsIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { TokenIcon } from '@dimensiondev/icons/TokenIcon';
import { UserIcon } from '@dimensiondev/icons/UserIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';

import { IconGridDemo } from '#/app/iconography/IconGridDemo.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';
import { Link } from '#/esm/Link.js';

const FIGMA_URL = 'https://www.figma.com/design/PcnGMxFePSMsTvlKvWOus1/Firefly-Foundations?node-id=1179-1263';

// Verbatim from the "Firefly icon guidelines" frame in Firefly Foundations.
const FIGMA_GUIDELINES_ZH = `Firefly 的 icon library 基于品牌视觉语言构建。通过提取 Logo 中的“◼︎”方形元素，并融入 icon 绘制体系，形成具有辨识度的 Firefly 风格。该风格强调 pixel-based geometry 与结构统一性，确保整体视觉一致。

1. ICON 绘制在 24*24 的 Frame 栅格中完成；
2. 每个 ICON 的 Vector 直接在 Frame 下层并且设置 Constraints 为 Scale（目的：确保 icon 在不同 size 下可以正确缩放）；
3. 如果新增 wrapper 需要新建 Frame（对 Frame 添加 auto layout）然后从 Assets 拖动 ICON instance 到 Wrapper 并且创建 Component（如需添加属性可点击 Wrapper 再点击属性面板的 Add variant）；
4. ICON 命名规范为 icon/{style}/{name}，例：icon/outline/search；
5. 暂定五个 ICON Size（14/16/20/24/28）以满足大部分使用场景。`;

const FIGMA_RULES = [
    'Draw every icon in a 24×24 frame grid.',
    'Put the vector directly under the frame and set its constraints to Scale, so the icon scales correctly at every size.',
    'A new wrapper is a new auto-layout frame: drag the icon instance in from Assets and make it a component (add properties with Add variant).',
    'Name icons icon/{style}/{name}, e.g. icon/outline/search. The code name is the same kebab-case {name}.',
    'Five sizes cover the product: 14, 16, 20, 24 and 28.',
];

const SIZES: ReadonlyArray<{ size: number; stroke: string; className: string }> = [
    { size: 14, stroke: '1', className: 'size-3.5' },
    { size: 16, stroke: '1.25', className: 'size-4' },
    { size: 20, stroke: '1.5', className: 'size-5' },
    { size: 24, stroke: '1.75', className: 'size-6' },
    { size: 28, stroke: '2', className: 'size-7' },
];

interface Principle {
    title: string;
    body: string;
    icons: IconComponent[];
}

const CONSTRUCTION: Principle[] = [
    {
        title: '1.75 stroke, square ends',
        body: 'Every outline glyph is a single 1.75 stroke on the 24 grid with butt caps and mitre joins — no round caps, no round joins. No corner is sharper than about 84°: a sharper join is cut flat, or the side ends on a short square step. The stroke scales with the box, which gives the 1 / 1.25 / 1.5 / 2 weights of the smaller and larger sizes.',
        icons: [ArrowRightIcon, ChevronDownIcon, SearchIcon],
    },
    {
        title: 'Live area and containers',
        body: 'Artwork stays inside 2–22. Circular containers are a 9 radius circle (3–21); square containers run 4–20. Glyphs that share a container share its outer size, so they line up when swapped.',
        icons: [PredictionsIcon, AddCircleIcon, CalendarIcon],
    },
    {
        title: 'The notched corner',
        body: 'The ◼︎ from the logo is cut out of one corner of a rectangular container: the stroke stops one stroke-width short of the corner, leaving a missing square. The filled style removes the same square from the solid.',
        icons: [HomeIcon, WalletIcon, BookmarkIcon, EventsIcon],
    },
    {
        title: 'The open centre pixel',
        body: 'Where two strokes cross, the crossing pixel is left open, so an X or a plus-shaped detail reads as four strokes around a square gap. Small circles that act as heads or hubs square off one quadrant instead.',
        icons: [CloseIcon, ClearIcon, TokenIcon, UserIcon],
    },
    {
        title: 'Pixel dots',
        body: 'Dots, ellipses and short dashes are 1.75 squares, never circles. Treat them as single pixels of the stroke grid.',
        icons: [MoreIcon, CommentIcon, FireflyAiIcon],
    },
];

const STYLE_RULES = [
    {
        title: 'Outline and filled',
        body: 'Every glyph ships both styles. Outline is the default; filled is the selected / active state of the same glyph (tab bars, toggled actions). The filled style is the outline silhouette made solid, with inner details knocked out at stroke width. Line-only glyphs (arrows, chevrons, check) look the same in both, and a few panel toggles are outline-only.',
    },
    {
        title: 'currentColor only',
        body: 'Fills and strokes are currentColor. Colour comes from the parent text colour, so one icon works in both themes and in every state colour. No baked hex, no masks, no clip paths.',
    },
    {
        title: 'Not icons',
        body: 'Brand marks (chains, tokens, social platforms, partners), illustrations, empty states and OG backgrounds are not part of the icon set and keep their own colours in @dimensiondev/assets.',
    },
];

const USAGE = `import { HomeIcon } from '@dimensiondev/icons/HomeIcon';

<HomeIcon className="size-6" />                       // 24px outline, inherits text colour
<HomeIcon className="size-5" variant="filled" />      // 20px, selected state
<HomeIcon width={16} height={16} title="Home" />     // explicit size, announced to screen readers`;

const ADDING = [
    'Look for the glyph in the Figma library first; reuse it under its Figma name.',
    'If Figma has nothing close, draw it in packages/icons/scripts/design.py with the toolkit there (box, circle, mark, dot) so it inherits the construction rules above, then run `pnpm --filter @dimensiondev/icons design`.',
    'Check it on the Icons page next to its neighbours at 16 and 24, in both styles, and send it to design for review.',
    'Never add an external icon package or a loose .svg icon to an app.',
];

export default function IconographyPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Iconography"
                description="Guidelines for the Firefly icon set (@dimensiondev/icons). The library is built from the brand's visual language: the ◼︎ square from the logo is drawn into every glyph, giving a pixel-based geometry and one consistent structure."
            >
                <p className="mt-3 text-sm text-second">
                    Source:{' '}
                    <a href={FIGMA_URL} target="_blank" rel="noreferrer" className="text-fireflyBrand hover:underline">
                        Firefly Foundations › Iconography
                    </a>
                    . Browse every glyph on the{' '}
                    <Link href="/icons" className="text-fireflyBrand hover:underline">
                        Icons
                    </Link>{' '}
                    page.
                </p>
            </PageHeading>

            <Section
                title="Figma guidelines"
                description="The five rules from the design team's guideline frame."
                contentClassName="flex flex-col gap-6"
            >
                <ol className="list-decimal space-y-2 pl-5 text-sm text-main">
                    {FIGMA_RULES.map((rule) => (
                        <li key={rule}>{rule}</li>
                    ))}
                </ol>
                <details className="text-xs text-second">
                    <summary className="cursor-pointer">Original text</summary>
                    <p className="mt-3 whitespace-pre-line leading-5">{FIGMA_GUIDELINES_ZH}</p>
                </details>
            </Section>

            <Section
                title="Sizes"
                description="One 24-grid source per glyph. The box sets the size and the stroke scales with it, landing on the weights the Figma library uses at each size."
                contentClassName="flex flex-wrap items-start justify-center gap-6"
            >
                {SIZES.map(({ size, stroke, className }) => (
                    <IconGridDemo key={size} label={`${size}px · stroke ${stroke}`}>
                        <NotificationIcon className={className} />
                    </IconGridDemo>
                ))}
            </Section>

            <Section title="Construction" contentClassName="flex flex-col gap-8">
                {CONSTRUCTION.map(({ title, body, icons }) => (
                    <div key={title} className="flex flex-col gap-4 md:flex-row md:items-center">
                        <div className="md:w-1/2">
                            <p className="text-sm font-semibold text-main">{title}</p>
                            <p className="mt-1 text-xs leading-5 text-second">{body}</p>
                        </div>
                        <div className="flex flex-wrap gap-3 md:w-1/2 md:justify-end">
                            {icons.map((Icon) => (
                                <IconGridDemo key={Icon.displayName} label={Icon.displayName}>
                                    <Icon className="size-12" />
                                </IconGridDemo>
                            ))}
                        </div>
                    </div>
                ))}
            </Section>

            <Section
                title="Outline and filled"
                description="The same glyph in both styles; filled marks the selected state."
                contentClassName="flex flex-wrap items-center justify-center gap-6"
            >
                {[HomeIcon, WalletIcon, NotificationIcon, UserIcon, PredictionsIcon].map((Icon) => (
                    <div key={Icon.displayName} className="flex items-center gap-3 text-main">
                        <Icon className="size-8" />
                        <Icon className="size-8" variant="filled" />
                    </div>
                ))}
            </Section>

            <Section title="Rules" contentClassName="flex flex-col gap-4">
                {STYLE_RULES.map((rule) => (
                    <div key={rule.title} className="border-b border-secondaryLine pb-4 last:border-b-0 last:pb-0">
                        <p className="text-sm font-semibold text-main">{rule.title}</p>
                        <p className="mt-1 text-xs leading-5 text-second">{rule.body}</p>
                    </div>
                ))}
            </Section>

            <Section title="Using an icon" contentClassName="block">
                <pre className="overflow-x-auto font-mono text-xs leading-6 text-main">{USAGE}</pre>
            </Section>

            <Section title="Adding an icon" contentClassName="block">
                <ol className="list-decimal space-y-2 pl-5 text-sm text-main">
                    {ADDING.map((step) => (
                        <li key={step}>{step}</li>
                    ))}
                </ol>
            </Section>
        </main>
    );
}
