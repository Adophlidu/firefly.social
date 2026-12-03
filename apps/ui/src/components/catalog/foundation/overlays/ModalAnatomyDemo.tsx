import { ModalBody } from '@dimensiondev/ui/ModalBody';
import { ModalFooter } from '@dimensiondev/ui/ModalFooter';
import { ModalHeader } from '@dimensiondev/ui/ModalHeader';
import { ModalPanel } from '@dimensiondev/ui/ModalPanel';
import type { ReactNode } from 'react';

function Tag({ children }: { children: ReactNode }) {
    return <span className="rounded bg-highlight/10 px-1.5 py-0.5 font-mono text-xs text-highlight">{children}</span>;
}

/**
 * The same parts as the live Modal, laid out statically. The real ModalTitle is a headlessui
 * DialogTitle, which throws outside a Dialog, so the title bar is drawn as a plain row here.
 */
export function ModalAnatomyDemo() {
    return (
        <div className="flex w-full flex-wrap items-start gap-8">
            <ModalPanel size="sm" className="border border-secondaryLine max-md:max-h-none max-md:rounded-xl">
                <ModalHeader showHandle={false} className="border-b border-dashed border-highlight/40">
                    <div className="flex items-center gap-2 p-4">
                        <span className="min-w-0 grow text-center text-lg font-bold leading-snug">Delete draft</span>
                    </div>
                </ModalHeader>
                <ModalBody className="border-b border-dashed border-highlight/40 pt-4">
                    <p className="text-sm text-second">This draft and its attachments will be removed for good.</p>
                </ModalBody>
                <ModalFooter className="pt-4 md:flex-row">
                    <span className="rounded-full border border-secondaryLine px-4 py-2 text-sm font-bold">Cancel</span>
                    <span className="rounded-full bg-danger px-4 py-2 text-sm font-bold text-white">Delete</span>
                </ModalFooter>
            </ModalPanel>
            <ul className="flex flex-col gap-3 text-sm text-second">
                <li>
                    <Tag>Modal</Tag> root: Dialog, backdrop, stacking, Escape. Props API unchanged.
                </li>
                <li>
                    <Tag>ModalPanel</Tag> <code>data-slot=&quot;modal-panel&quot;</code> surface and width; bottom sheet
                    below md.
                </li>
                <li>
                    <Tag>ModalHeader</Tag> <code>data-slot=&quot;modal-header&quot;</code> drag handle plus title area.
                </li>
                <li>
                    <Tag>ModalTitle</Tag> <code>data-slot=&quot;modal-title&quot;</code> DialogTitle with the close or
                    back button.
                </li>
                <li>
                    <Tag>ModalBody</Tag> <code>data-slot=&quot;modal-body&quot;</code> padded, scrolls on phones.
                </li>
                <li>
                    <Tag>ModalFooter</Tag> <code>data-slot=&quot;modal-footer&quot;</code> action row.
                </li>
            </ul>
        </div>
    );
}
