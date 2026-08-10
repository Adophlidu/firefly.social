'use client';

import { memo, useState } from 'react';

import { CheckIcon, CopyIcon } from '#/components/catalog/real-icons.js';

interface UsageCodeProps {
    code: string;
}

export const UsageCode = memo(function UsageCode({ code }: UsageCodeProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        void navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className="relative overflow-hidden rounded-2xl border border-line bg-bgModal">
            <button
                type="button"
                onClick={handleCopy}
                aria-label={copied ? 'Copied' : 'Copy code'}
                className="absolute right-3 top-3 rounded-lg p-1.5 text-second hover:bg-lightBg hover:text-main"
            >
                {copied ? <CheckIcon className="size-3.5 text-highlight" /> : <CopyIcon className="size-3.5" />}
            </button>
            <pre className="overflow-x-auto p-5 text-sm leading-6">
                <code className="font-mono text-main">{code}</code>
            </pre>
        </div>
    );
});
