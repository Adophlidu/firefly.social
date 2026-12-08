import MiniLogo from '@dimensiondev/assets/miniLogo.svg';
import { FestiveSantaHat } from '@dimensiondev/ui/festive/FestiveSantaHat';

import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { FestiveSkinScope } from '#/components/catalog/product/seasonal/FestiveSkinScope.js';
import { Section } from '#/components/chrome/Section.js';

export const FESTIVE_SKIN_RULES: readonly GuidelineRule[] = [
    {
        title: 'Mount festive components only behind the skin switch',
        detail: (
            <>
                Render them only while <code>useFestiveSkin()</code> is true and load them with{' '}
                <code>dynamic(..., {'{ ssr: false }'})</code>: the server never renders skin markup (no hydration
                mismatch) and the rest of the year ships none of the code. Their styles are scoped under{' '}
                <code>html[data-skin=&apos;xmas&apos;]</code>, which <code>@dimensiondev/utils/festiveSkin</code> sets
                from Dec 15 to Jan 2 unless the visitor turns the skin off in Settings. Outside it they render unstyled.
            </>
        ),
    },
    {
        title: 'Decoration, never information',
        detail: (
            <>
                Every piece is <code>aria-hidden</code> and takes no pointer events; text next to it carries the
                meaning. A decoration never replaces a label or an icon from <code>@dimensiondev/icons</code>.
            </>
        ),
    },
    {
        title: 'Trading surfaces stay calm',
        detail: (
            <>
                No decorations or lights next to prices, charts, order forms or prediction odds, and nothing recolours
                up/down. On those routes the snowfall runs <code>intensity=&quot;calm&quot;</code> without motes and the
                aurora is <code>calm</code> or <code>hidden</code> (apps/web <code>resolveFestiveRouteMood</code>).
            </>
        ),
    },
    {
        title: 'One atmosphere per document, cheap animation only',
        detail: (
            <>
                <code>FestiveSnowfall</code> and <code>FestiveAurora</code> mount full-viewport layers on{' '}
                <code>&lt;body&gt;</code>, keyed so a second instance reuses the first: mount them once, at the root.
                CSS animates <code>transform</code> and <code>opacity</code> only; the canvas caps the device pixel
                ratio at 2, scales its particle budget to the viewport and the device, and stops while the tab or{' '}
                <code>html[data-hidden]</code> is hidden. Add no scroll listeners or per-frame React state around them.
            </>
        ),
    },
    {
        title: 'Every motion has a still fallback',
        detail: (
            <>
                Under <code>prefers-reduced-motion</code> the snowfall draws one still frame and ignores blizzards, the
                aurora ribbons rest, and bulbs and the lantern glow stop twinkling. A new festive animation needs the
                same.
            </>
        ),
    },
];

export function FestiveSkinGuidelines() {
    return (
        <>
            <RuleList rules={FESTIVE_SKIN_RULES} />
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <FestiveSkinScope>
                    <Specimen verdict="do" caption="The Santa hat on the flame, beside the name that says it all.">
                        <span className="flex items-center gap-3 pt-2 text-sm font-semibold text-main">
                            <span className="relative flex" data-festive="logo">
                                <MiniLogo width={31} height={40} />
                                <FestiveSantaHat />
                            </span>
                            Firefly
                        </span>
                    </Specimen>
                    <Specimen verdict="dont" caption="A decoration on a price or any other trading figure.">
                        <span className="flex items-center pt-2 text-sm font-semibold text-main">
                            <span className="relative flex">
                                BTC $97,412.30 +2.1%
                                <FestiveSantaHat />
                            </span>
                        </span>
                    </Specimen>
                </FestiveSkinScope>
            </Section>
        </>
    );
}
