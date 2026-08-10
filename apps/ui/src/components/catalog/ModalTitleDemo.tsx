'use client';

import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { Dialog, DialogPanel } from '@headlessui/react';
import { memo, useState } from 'react';

// ModalTitle renders a headlessui DialogTitle, which throws outside a Dialog ancestor -- so
// the live demo has to open a real Dialog (matching how ModalTitle is always used in production)
// rather than render the bar inline in the (server) overlays page.
export const ModalTitleDemo = memo(function ModalTitleDemo({ variant }: { variant: 'close' | 'back' }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button
                type="button"
                className="rounded-lg border border-line px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(true)}
            >
                Open
            </button>
            <Dialog open={open} onClose={() => setOpen(false)} className="relative z-50">
                <div className="fixed inset-0 bg-main/25" aria-hidden="true" onClick={() => setOpen(false)} />
                <div className="fixed inset-0 flex items-center justify-center p-4">
                    <DialogPanel className="w-[355px] overflow-hidden rounded-xl border border-line bg-lightBottom dark:bg-darkBottom">
                        {variant === 'back' ? (
                            <ModalTitle
                                title="Confirm action"
                                enableClose={false}
                                enableBack
                                backTooltip="Back"
                                onBack={() => setOpen(false)}
                            />
                        ) : (
                            <ModalTitle title="Confirm action" closeTooltip="Close" onClose={() => setOpen(false)} />
                        )}
                    </DialogPanel>
                </div>
            </Dialog>
        </>
    );
});
