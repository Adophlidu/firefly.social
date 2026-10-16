'use client';

import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { ComposerToolButton } from '@dimensiondev/ui/ComposerToolButton';

export function ComposerToolButtonDemo() {
    return (
        <div className="flex gap-2">
            <ComposerToolButton icon={<CopyIcon className="size-5" />} label="Attach" onClick={() => {}} />
            <ComposerToolButton icon={<CopyIcon className="size-5" />} label="Attach" disabled onClick={() => {}} />
        </div>
    );
}
