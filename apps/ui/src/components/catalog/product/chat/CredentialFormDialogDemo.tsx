'use client';

import { IconButton } from '@dimensiondev/ui/IconButton';
import { Modal } from '@dimensiondev/ui/Modal';
import { memo, useState } from 'react';

import { CloseIcon } from '#/components/catalog/shared/real-icons.js';

const FIELDS = ['Key', 'Secret', 'Passphrase'] as const;

const CredentialForm = memo(function CredentialForm({ onCancel }: { onCancel?: () => void }) {
    const [fields, setFields] = useState<Record<string, string>>({});
    const canSubmit = FIELDS.every((name) => (fields[name] ?? '').trim().length > 0);

    return (
        <form
            className="flex flex-col gap-4 text-left"
            onSubmit={(event) => {
                event.preventDefault();
            }}
        >
            <p className="text-xs text-second">
                Only you can use these keys. They are never shown again after they are saved.
            </p>
            {FIELDS.map((name) => (
                <label key={name} className="flex flex-col gap-1">
                    <span className="text-xs text-second">{name}</span>
                    <input
                        type="password"
                        autoComplete="off"
                        spellCheck={false}
                        value={fields[name] ?? ''}
                        onChange={(event) => setFields((current) => ({ ...current, [name]: event.target.value }))}
                        className="rounded-lg border border-secondaryLine bg-primaryBottom px-3 py-2 text-sm text-main outline-none focus:border-main"
                    />
                </label>
            ))}
            <ul className="list-disc space-y-1 pl-4 text-xs">
                <li>
                    <a
                        href="https://www.okx.com/account/my-api"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link underline-offset-2 hover:underline"
                    >
                        Create an API key on OKX
                    </a>
                </li>
                <li>
                    <a
                        href="https://www.okx.com/help/api-faq"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link underline-offset-2 hover:underline"
                    >
                        OKX API FAQ
                    </a>
                </li>
            </ul>
            <div className="mt-1 flex justify-end gap-2">
                <button
                    type="button"
                    onClick={onCancel}
                    className="rounded-full px-4 py-1.5 text-sm font-bold text-main hover:bg-lightBg"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={!canSubmit}
                    className="rounded-full bg-main px-4 py-1.5 text-sm font-bold text-primaryBottom disabled:opacity-40"
                >
                    Save
                </button>
            </div>
        </form>
    );
});

export const CredentialFormDialogDemo = memo(function CredentialFormDialogDemo() {
    const [open, setOpen] = useState(false);

    return (
        <div className="flex w-full flex-col items-start gap-4">
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(true)}
            >
                Open
            </button>
            <div className="relative flex w-full items-center justify-center rounded-xl p-6">
                <div className="relative flex w-full max-w-[420px] flex-col rounded-md bg-lightBottom text-left dark:bg-darkBottom md:rounded-xl">
                    <div className="flex w-full items-center justify-center gap-2 rounded-t-[12px] p-4">
                        <IconButton aria-label="Close" tooltip="Close" className="cursor-pointer text-main">
                            <CloseIcon width={24} height={24} className="text-main" />
                        </IconButton>
                        <div className="h-6 shrink grow basis-0 text-center text-lg font-bold leading-snug text-main">
                            OKX exchange API key
                        </div>
                        <div className="flex size-8 items-center justify-end" />
                    </div>
                    <div className="p-6 pt-0">
                        <CredentialForm />
                    </div>
                </div>
            </div>
            <Modal
                open={open}
                onClose={() => setOpen(false)}
                className="w-[calc(100%-40px)] text-left md:w-[420px]"
                title="OKX exchange API key"
                enableClose
                enableBackdrop={false}
            >
                <CredentialForm onCancel={() => setOpen(false)} />
            </Modal>
        </div>
    );
});
