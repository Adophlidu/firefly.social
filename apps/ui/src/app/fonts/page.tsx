import '#/app/fonts/fonts.css';

import { FontSpecimen } from '#/app/fonts/FontSpecimen.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const SPECIMEN_GRID = 'grid gap-4 sm:grid-cols-2';

export default function FontsPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Fonts"
                description="The .ttf files in apps/web/public/font, served at https://firefly.social/font/*. Firefly's UI runs on system fonts + Inter; these faces exist for server-rendered Open Graph / share images (Satori, see apps/web/src/services/getSatoriFonts.ts), which can't use the browser font stack. Specimens load from that absolute URL, so they render once this catalog is served at firefly.social/ui and fall back to a system font on localhost."
            />

            <Section
                title="Open Graph fonts"
                description="Registered in getSatoriFonts.ts and layered by script coverage — Inter/NotoSans for Latin, NotoSansSC for CJK, Symbols 2 for pictographs, Bedstead for numeric display."
                contentClassName={SPECIMEN_GRID}
            >
                <FontSpecimen
                    name="Inter"
                    fontFamily="Inter"
                    fallback="sans-serif"
                    files={['Inter-Regular.ttf', 'Inter-Bold.ttf']}
                    weights="400 · 700"
                    usage="Primary OG body text (prediction, swap, perps, tip, post, article)."
                    sample="The quick brown fox jumps over the lazy dog 0123456789"
                />
                <FontSpecimen
                    name="Bedstead"
                    fontFamily="Bedstead"
                    fallback="monospace"
                    files={['Bedstead-Regular.ttf', 'Bedstead-Bold.ttf']}
                    weights="400 · 700"
                    usage="Seven-segment display face for numeric OG headings (tip, channel, profile, token); also in-app PredictionPositionItem."
                    sample="FIREFLY 0123456789 $1,234.56"
                />
                <FontSpecimen
                    name="NotoSans"
                    fontFamily="NotoSans"
                    fallback="sans-serif"
                    files={['NotoSans-Regular.ttf', 'NotoSans-Bold.ttf']}
                    weights="400 · 700"
                    usage="Extended Latin / Cyrillic / Greek fallback for OG text (swap, perps, tip). ~22 MB each."
                    sample="Voix ambiguë d’un cœur — Пример текста — Ελληνικά"
                />
                <FontSpecimen
                    name="NotoSansSC"
                    fontFamily="NotoSansSC"
                    fallback="sans-serif"
                    files={['NotoSansSC-Regular.ttf', 'NotoSansSC-Bold.ttf']}
                    weights="400 · 700"
                    usage="Simplified Chinese coverage for OG text (prediction, profile, channel, article, token). ~10 MB each."
                    sample="敏捷的棕色狐狸跳过懒狗 0123456789"
                />
                <FontSpecimen
                    name="Noto Sans Symbols 2"
                    fontFamily="Noto Sans Symbols 2"
                    fallback="sans-serif"
                    files={['NotoSansSymbols2-Regular.ttf']}
                    weights="400"
                    usage="Pictographic / dingbat glyphs missing from Inter, for OG post and article images."
                    sample="☀ ☁ ☂ ★ ☯ ⚑ ✦ ✈ ⬡ ⬢ ▷ ◆"
                />
            </Section>

            <Section
                title="Bundled, not wired"
                description="Present in the folder but not referenced by any OG route or getSatoriFonts.ts today."
                contentClassName={SPECIMEN_GRID}
            >
                <FontSpecimen
                    name="NotoSansSinhala"
                    fontFamily="NotoSansSinhala"
                    fallback="sans-serif"
                    files={['NotoSansSinhala-Regular.ttf', 'NotoSansSinhala-Bold.ttf']}
                    weights="400 · 700"
                    usage="Sinhala script coverage — staged for OG use, no consumer yet."
                    sample="සිංහල අකුරු — Sinhala 0123456789"
                />
            </Section>
        </main>
    );
}
