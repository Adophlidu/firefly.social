import { FLAT_CATALOG, getFlatEntry } from '#/catalog/registry.js';
import { buildComponentMarkdown } from '#/helpers/componentMarkdown.js';

export const dynamic = 'force-static';
export const dynamicParams = false;

interface Context {
    params: Promise<{ category: string; component: string }>;
}

export function generateStaticParams() {
    return FLAT_CATALOG.map((entry) => ({ category: entry.category, component: entry.slug }));
}

/** Served at `/ui/<category>/<component>.md` through the `beforeFiles` rewrite in next.config.ts. */
export async function GET(_request: Request, { params }: Context) {
    const { category, component } = await params;
    const entry = getFlatEntry(category, component);
    if (!entry) return new Response('Not found', { status: 404 });

    return new Response(await buildComponentMarkdown(entry), {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    });
}
