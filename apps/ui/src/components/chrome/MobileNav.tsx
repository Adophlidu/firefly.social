'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import { Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react';
import { memo, useState } from 'react';

import type { CatalogNavCategory } from '#/catalog/types.js';
import { Sidebar } from '#/components/chrome/Sidebar.js';

/**
 * The desktop Sidebar is `hidden md:block` — this is the only way to reach
 * the catalog tree below that breakpoint, so it renders the same Sidebar
 * inside a slide-over Dialog instead of duplicating the nav markup.
 */
export const MobileNav = memo(function MobileNav({ catalogNav }: { catalogNav: readonly CatalogNavCategory[] }) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open catalog menu"
                className="rounded-lg border border-secondaryLine p-1.5 text-second hover:border-fireflyBrand hover:text-main md:hidden"
            >
                <MenuIcon className="size-5" aria-hidden />
            </button>
            <Dialog open={open} onClose={setOpen} className="relative z-50 md:hidden">
                <DialogBackdrop className="fixed inset-0 bg-black/30 duration-150 data-[closed]:opacity-0" />
                <div className="fixed inset-0 flex">
                    <DialogPanel className="flex h-full w-72 max-w-[80vw] flex-col bg-primaryBottom shadow-xl duration-150 data-[closed]:-translate-x-full">
                        <div className="flex shrink-0 items-center justify-between border-b border-secondaryLine p-4">
                            <span className="text-sm font-semibold text-main">Catalog</span>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                aria-label="Close catalog menu"
                                className="rounded-lg p-1 text-second hover:text-main"
                            >
                                <CloseIcon className="size-5" aria-hidden />
                            </button>
                        </div>
                        <Sidebar catalogNav={catalogNav} className="min-h-0 flex-1" onNavigate={() => setOpen(false)} />
                    </DialogPanel>
                </div>
            </Dialog>
        </>
    );
});
