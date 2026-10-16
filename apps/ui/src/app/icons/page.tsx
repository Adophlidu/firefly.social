import { IconCatalog } from '#/app/icons/IconCatalog.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Link } from '#/esm/Link.js';

export default function IconsPage() {
    return (
        <main className="mx-auto max-w-6xl px-6 py-16">
            <PageHeading
                title="Icons"
                description="Every glyph in @dimensiondev/icons, outline and filled. “Figma” icons come from the Firefly Foundations library; “Firefly” icons were drawn to the same guidelines where the library had no match. Click a card to copy its import."
            >
                <p className="mt-3 text-sm text-second">
                    Construction rules live on the{' '}
                    <Link href="/iconography" className="text-fireflyBrand hover:underline">
                        Iconography
                    </Link>{' '}
                    page. Brand marks (chains, tokens, social platforms, partners) are not part of the icon set and stay
                    in @dimensiondev/assets.
                </p>
            </PageHeading>
            <IconCatalog />
        </main>
    );
}
