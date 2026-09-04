import type { FlatCatalogEntry } from '#/catalog/registry.js';
import { Link } from '#/esm/Link.js';

interface ComponentFooterNavProps {
    prev: FlatCatalogEntry | null;
    next: FlatCatalogEntry | null;
}

export function ComponentFooterNav({ prev, next }: ComponentFooterNavProps) {
    if (!prev && !next) return null;

    return (
        <nav className="mt-16 grid grid-cols-2 gap-4 border-t border-secondaryLine pt-8">
            <div>
                {prev ? (
                    <Link
                        href={`/${prev.category}/${prev.slug}`}
                        className="block rounded-2xl border border-secondaryLine p-4 transition-colors hover:border-fireflyBrand"
                    >
                        <p className="text-xs text-second">← Previous</p>
                        <p className="mt-1 font-medium">{prev.title}</p>
                    </Link>
                ) : null}
            </div>
            <div>
                {next ? (
                    <Link
                        href={`/${next.category}/${next.slug}`}
                        className="block rounded-2xl border border-secondaryLine p-4 text-right transition-colors hover:border-fireflyBrand"
                    >
                        <p className="text-xs text-second">Next →</p>
                        <p className="mt-1 font-medium">{next.title}</p>
                    </Link>
                ) : null}
            </div>
        </nav>
    );
}
