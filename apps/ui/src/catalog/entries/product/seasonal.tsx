import type { CatalogCategory } from '#/catalog/types.js';
import {
    FestiveAuroraDemo,
    FestiveSleighDemo,
    FestiveSnowfallDemo,
} from '#/components/catalog/product/seasonal/FestiveAtmosphereDemo.js';
import {
    FestiveGarlandDemo,
    FestiveGarlandStrandDemo,
} from '#/components/catalog/product/seasonal/FestiveGarlandDemo.js';
import { FestiveLogoSnowDemo } from '#/components/catalog/product/seasonal/FestiveLogoSnowDemo.js';
import { FestiveSantaHatDemo } from '#/components/catalog/product/seasonal/FestiveSantaHatDemo.js';

export const seasonalCategory: CatalogCategory = {
    slug: 'seasonal',
    section: 'product',
    label: 'Seasonal',
    description:
        'The Christmas skin: decorations that render only behind <html data-skin="xmas"> (Dec 15 – Jan 2 unless switched off in Settings). These pages switch the skin on while they are open.',
    entries: [
        {
            slug: 'festive-garland',
            title: 'Festive Garland',
            description:
                'Live @dimensiondev/ui/festive/FestiveGarland — a string of firefly lights hung along the top of the desktop navigation sidebar (or, as variant="strand", across the content header). Absolutely positioned at the top-left of its parent and as wide as --sidebar-expanded-width; every bulb twinkles on its own period. aria-hidden, no pointer events.',
            examples: [
                {
                    render: <FestiveGarlandDemo />,
                    usage: `// Loaded only while the skin is on, so the rest of the year ships none of it.
const FestiveGarland = dynamic(() => import('@dimensiondev/ui/festive/FestiveGarland').then((m) => m.FestiveGarland), { ssr: false });

{festive ? <FestiveGarland className="sidebar-expanded-only" /> : null}`,
                },
                {
                    label: 'Strand',
                    description:
                        'variant="strand": a lighter, shallower string as wide as its positioned parent, hung across the content column\'s sticky header (apps/web ContentHeader). FestiveDecor.css shows it from md up and only while <html data-festive-mood="full">.',
                    render: <FestiveGarlandStrandDemo />,
                    usage: `{festive ? <FestiveGarland variant="strand" /> : null}`,
                },
            ],
        },
        {
            slug: 'festive-logo-snow',
            title: 'Festive Logo Snow',
            description:
                'Live @dimensiondev/ui/festive/FestiveLogoSnow — snow settled on the Firefly wordmark, one drift per letter. placement="sidebar" offsets it for the desktop sidebar logo (flame + wordmark); placement="wordmark" lays it over a bare wordmark that is its positioned parent (the mobile header).',
            examples: [
                {
                    render: <FestiveLogoSnowDemo />,
                    usage: `import { FestiveLogoSnow } from '@dimensiondev/ui/festive/FestiveLogoSnow';

<span className="relative inline-flex">
  <Wordmark width={93} height={16} />
  {festive ? <FestiveLogoSnow placement="wordmark" /> : null}
</span>`,
                },
            ],
        },
        {
            slug: 'festive-santa-hat',
            title: 'Festive Santa Hat',
            description:
                "Live @dimensiondev/ui/festive/FestiveSantaHat — a pixel-art Santa hat drawn on the flame logo's own 12x16 pixel grid, leaning right with a flopped tip and pom-pom. Mounted inside the logo's positioned box right after the 31x40 flame (top-left corner); its brim covers the flame's top tips. aria-hidden, no pointer events.",
            examples: [
                {
                    render: <FestiveSantaHatDemo />,
                    usage: `const FestiveSantaHat = dynamic(() => import('@dimensiondev/ui/festive/FestiveSantaHat').then((m) => m.FestiveSantaHat), { ssr: false });

<span className="relative flex items-center" data-festive="logo">
  <MiniLogo width={31} height={40} />
  {festive ? <FestiveSantaHat /> : null}
</span>`,
                },
            ],
        },
        {
            slug: 'festive-snowfall',
            title: 'Festive Snowfall',
            description:
                'Live @dimensiondev/ui/festive/FestiveSnowfall — the canvas snowfall: three parallax depths, wind, gold firefly motes, and a short blizzard on FESTIVE_BLIZZARD_EVENT. Mounts full-viewport layers on <body> (behind and just in front of the app wrapper) and renders nothing in place, so the demo covers this page while switched on.',
            examples: [
                {
                    label: 'Full',
                    description: 'Most routes: three layers, motes, blizzards.',
                    render: <FestiveSnowfallDemo />,
                    usage: `import { FestiveSnowfall } from '@dimensiondev/ui/festive/FestiveSnowfall';

<FestiveSnowfall theme={theme} intensity="full" motes getReadingSpan={readAppShellSpan} />`,
                },
                {
                    label: 'Calm',
                    description: 'Trading and chart routes: no front layer, no motes, thinner snow, blizzards ignored.',
                    render: <FestiveSnowfallDemo intensity="calm" />,
                    usage: `<FestiveSnowfall theme={theme} intensity="calm" motes={false} />`,
                },
            ],
        },
        {
            slug: 'festive-aurora',
            title: 'Festive Aurora',
            description:
                'Live @dimensiondev/ui/festive/FestiveAurora — the sky of the skin: three slow aurora ribbons on the dark theme, a faint winter-morning wash on the light one. Pure CSS (transform and opacity only), mounted as a full-viewport layer on <body>; mode="calm" and "hidden" show nothing.',
            examples: [
                {
                    render: <FestiveAuroraDemo />,
                    usage: `import { FestiveAurora } from '@dimensiondev/ui/festive/FestiveAurora';

<FestiveAurora mode={mood === 'full' ? 'full' : mood === 'calm' ? 'calm' : 'hidden'} />`,
                },
            ],
        },
        {
            slug: 'festive-sleigh',
            title: 'Festive Sleigh',
            description:
                "Live @dimensiondev/ui/festive/FestiveSleigh — Santa's sleigh and four reindeer crossing the top quarter of the night sky: a faint moon-lit silhouette with a gold sparkle trail, 14 s per crossing, once every 210 s (the first 20 s after mounting). Pure CSS (transform and opacity), portalled to <body> at z 19 beside the aurora. Mount it on the dark theme and full-mood routes only; it renders nothing under prefers-reduced-motion and pauses under html[data-hidden].",
            examples: [
                {
                    render: <FestiveSleighDemo />,
                    usage: `import { FestiveSleigh } from '@dimensiondev/ui/festive/FestiveSleigh';

{theme === 'dark' && mood === 'full' ? <FestiveSleigh /> : null}`,
                },
            ],
        },
    ],
};
