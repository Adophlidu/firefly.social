'use client';

import { Dialog, DialogBackdrop, DialogPanel } from '@headlessui/react';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { memo, useState } from 'react';

import { Sidebar } from '#/components/catalog/Sidebar.js';

/**
 * The desktop Sidebar is `hidden md:block` — this is the only way to reach
 * the catalog tree below that breakpoint, so it renders the same Sidebar
 * inside a slide-over Dialog instead of duplicating the nav markup.
 */
export const MobileNav = memo(function MobileNav() {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open catalog menu"
                className="rounded-lg border border-line p-1.5 text-second hover:border-fireflyBrand hover:text-main md:hidden"
            >
                <Bars3Icon className="size-5" aria-hidden />
            </button>
            <Dialog open={open} onClose={setOpen} className="relative z-50 md:hidden">
                <DialogBackdrop className="fixed inset-0 bg-black/30 duration-150 data-[closed]:opacity-0" />
                <div className="fixed inset-0 flex">
                    <DialogPanel className="flex h-full w-72 max-w-[80vw] flex-col bg-primaryBottom shadow-xl duration-150 data-[closed]:-translate-x-full">
                        <div className="flex items-center justify-between border-b border-line px-4 py-4">
                            <span className="text-sm font-semibold text-second">Catalog</span>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                aria-label="Close catalog menu"
                                className="rounded-lg p-1 text-second hover:text-main"
                            >
                                <XMarkIcon className="size-5" aria-hidden />
                            </button>
                        </div>
                        <Sidebar className="flex-1 overflow-y-auto px-4 py-4" onNavigate={() => setOpen(false)} />
                    </DialogPanel>
                </div>
            </Dialog>
        </>
    );
});
