'use client';

import { ComposerToolButton } from '@dimensiondev/ui/ComposerToolButton';

import { CopyIcon } from '#/components/catalog/shared/real-icons.js';

export function ComposerToolButtonDemo() {
    return (
        <div className="flex gap-2">
            <ComposerToolButton icon={<CopyIcon className="size-5" />} label="Attach" onClick={() => {}} />
            <ComposerToolButton icon={<CopyIcon className="size-5" />} label="Attach" disabled onClick={() => {}} />
        </div>
    );
}
