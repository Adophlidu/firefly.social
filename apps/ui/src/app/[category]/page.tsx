import { CATALOG, getCategory } from '#/catalog/registry.js';
import { notFound, redirect } from '#/esm/navigation.js';

interface Props {
    params: Promise<{ category: string }>;
}

export function generateStaticParams() {
    return CATALOG.map((category) => ({ category: category.slug }));
}

export default async function CategoryPage({ params }: Props) {
    const { category: categorySlug } = await params;
    const category = getCategory(categorySlug);
    if (!category || category.entries.length === 0) notFound();

    const first = category.entries[0];
    redirect(`/${category.slug}/${first.slug}`);
}
