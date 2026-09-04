import { ShadowSwatch } from '#/app/elevation/ShadowSwatch.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const GRID = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

export default function ElevationPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Elevation"
                description="Every named box-shadow in apps/web/tailwind.config.cjs (theme.extend.boxShadow), grouped by intent. Firefly has no numeric elevation ramp — shadows are purpose-built per surface. Values are applied inline on the tiles below, so they render the same here as in the product."
            />

            <Section
                title="Ambient"
                description="Soft, neutral shadows that lift a surface off the page. primary / primaryDark are the light- and dark-theme pair."
                contentClassName={GRID}
            >
                <ShadowSwatch
                    name="primary"
                    value="0px 0px 20px 0px rgba(0, 0, 0, 0.05)"
                    usage="Panels / cards, light theme."
                />
                <ShadowSwatch
                    name="primaryDark"
                    value="0px 0px 20px rgba(255, 255, 255, 0.12)"
                    usage="Panels / cards, dark theme."
                />
                <ShadowSwatch name="send" value="0px 0px 20px 0px #0000000D" usage="Composer / send bar." />
                <ShadowSwatch name="popover" value="0px 0px 16px 0px #65778633" usage="Popovers, dropdown menus." />
                <ShadowSwatch
                    name="messageShadow"
                    value="0px 0px 16px 0px rgba(101, 119, 134, 0.20)"
                    usage="Chat message bubbles."
                />
                <ShadowSwatch
                    name="lightS3"
                    value="0px 10px 24px 0px rgba(0, 0, 0, 0.06)"
                    usage="Raised light-theme sheet."
                />
            </Section>

            <Section
                title="Account cards"
                description="The connected-account card, one shadow per theme."
                contentClassName={GRID}
            >
                <ShadowSwatch
                    name="accountCardShadowLight"
                    value="0px 0px 20px 0px rgba(0, 0, 0, 0.05)"
                    usage="Account card, light theme."
                />
                <ShadowSwatch
                    name="accountCardShadowDark"
                    value="0px 0px 20px 0px rgba(255, 255, 255, 0.12)"
                    usage="Account card, dark theme."
                />
            </Section>

            <Section
                title="Platform cards"
                description="Offset drop shadows tinted with a platform's brand colour (rgb(var(--color-*))). Used on the per-network entry cards."
                contentClassName={GRID}
            >
                <ShadowSwatch
                    name="lensCard"
                    value="4px 4px 4px 0px rgb(var(--color-lens-primary))"
                    usage="Lens card."
                />
                <ShadowSwatch
                    name="farcasterCard"
                    value="4px 4px 4px 0px rgb(var(--color-farcaster-primary))"
                    usage="Farcaster card."
                />
                <ShadowSwatch
                    name="bskyCard"
                    value="4px 4px 4px 0px rgb(var(--color-bsky-primary))"
                    usage="Bluesky card."
                />
                <ShadowSwatch name="xCard" value="4px 4px 4px 0px rgb(var(--color-main))" usage="X card." />
                <ShadowSwatch
                    name="lightHighlightCard"
                    value="4px 4px 4px 0px rgb(var(--color-light-highlight))"
                    usage="Highlighted / featured card."
                />
                <ShadowSwatch
                    name="dangerCard"
                    value="4px 4px 4px 0px rgb(var(--color-danger))"
                    usage="Destructive / warning card."
                />
            </Section>

            <Section title="State" description="Focus / validation ring, not an elevation." contentClassName={GRID}>
                <ShadowSwatch
                    name="inputDanger"
                    value="0 0 0 3px rgba(255, 53, 69, 0.20)"
                    usage="Invalid input focus ring."
                />
            </Section>
        </main>
    );
}
