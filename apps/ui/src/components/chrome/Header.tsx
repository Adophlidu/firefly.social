import type { CatalogNavCategory } from '#/catalog/types.js';
import { IconGuidesToggle } from '#/components/chrome/IconGuidesToggle.js';
import { MobileNav } from '#/components/chrome/MobileNav.js';
import { ThemeToggle } from '#/components/chrome/ThemeToggle.js';
import { ViewportToggle } from '#/components/chrome/ViewportToggle.js';
import { Link } from '#/esm/Link.js';

export function Header({ catalogNav }: { catalogNav: readonly CatalogNavCategory[] }) {
    return (
        <header className="border-b border-secondaryLine">
            <div className="flex items-center justify-between px-6 py-5">
                <Link href="/">
                    {/* eslint-disable-next-line @next/next/no-img-element -- plain <img>, no next/image shim in this app yet */}
                    <img src="/ui/logo.svg" alt="Firefly" height={28} className="h-7 w-auto" />
                </Link>
                <div className="flex items-center gap-3">
                    <IconGuidesToggle />
                    <ViewportToggle />
                    <ThemeToggle />
                    <MobileNav catalogNav={catalogNav} />
                </div>
            </div>
        </header>
    );
}
