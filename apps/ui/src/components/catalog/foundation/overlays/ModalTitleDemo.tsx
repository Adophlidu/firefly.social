'use client';

import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { Dialog, DialogPanel } from '@headlessui/react';
import { memo, useState } from 'react';

// ModalTitle renders a headlessui DialogTitle, which throws outside a Dialog ancestor -- so
// the live demo has to open a real Dialog (matching how ModalTitle is always used in production)
// rather than render the bar inline in the (server) overlays page.
export const ModalTitleDemo = memo(function ModalTitleDemo({ variant }: { variant: 'close' | 'back' | 'steps' }) {
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState(0);
    return (
        <>
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(true)}
            >
                Open
            </button>
            <Dialog open={open} onClose={() => setOpen(false)} className="relative z-50">
                <div className="fixed inset-0 bg-main/25" aria-hidden="true" onClick={() => setOpen(false)} />
                <div className="fixed inset-0 flex items-center justify-center p-4">
                    <DialogPanel className="w-[355px] overflow-hidden rounded-xl border border-secondaryLine bg-bgModal">
                        {variant === 'steps' ? (
                            <>
                                {/* The same ModalTitle stays mounted across steps, so the button animates. */}
                                <ModalTitle
                                    title={step === 0 ? 'Step one' : 'Step two'}
                                    enableClose={step === 0}
                                    enableBack={step > 0}
                                    onBack={() => setStep(0)}
                                    onClose={() => setOpen(false)}
                                />
                                <div className="px-4 pb-4">
                                    <button
                                        type="button"
                                        className="w-full rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                                        onClick={() => setStep(step === 0 ? 1 : 0)}
                                    >
                                        {step === 0 ? 'Next step' : 'Previous step'}
                                    </button>
                                </div>
                            </>
                        ) : variant === 'back' ? (
                            <ModalTitle
                                title="Confirm action"
                                enableClose={false}
                                enableBack
                                onBack={() => setOpen(false)}
                            />
                        ) : (
                            <ModalTitle title="Confirm action" onClose={() => setOpen(false)} />
                        )}
                    </DialogPanel>
                </div>
            </Dialog>
        </>
    );
});
